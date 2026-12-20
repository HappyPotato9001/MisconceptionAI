import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { readFile, writeFile } from "node:fs/promises";

const testWork=["4(x+6)=40","4x+6=40"];
const room=()=> "QA-" + crypto.randomUUID().slice(0,8).toUpperCase();
const post=async(base,path,data={},classCode="DEMO")=>{
  assert.equal(new URL(base).hostname,"127.0.0.1");
  const start=performance.now();
  const response=await fetch(base+"/api/"+path,{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({classCode,...data}),signal:AbortSignal.timeout(16000)
  });
  return {status:response.status,body:await response.json(),ms:performance.now()-start};
};
function suite(file) {
  const rows=[];
  return {
    check:async(name,fn)=>{
      try { rows.push({name, status:"pass", detail:await fn()}); }
      catch(error) { rows.push({name,status:"fail",detail:String(error.stack)}); }
      console.log(JSON.stringify(rows.at(-1)));
      await writeFile(new URL(file,import.meta.url),JSON.stringify(rows,null,2)+"\n");
    },
    rows,
  };
}
const stats=(values)=>{
  const times=values.map(value=>value.ms).sort((a,b)=>a-b);
  const percentile=p=>Number(times[Math.ceil(times.length*p)-1].toFixed(2));
  return {count:times.length, p50:percentile(.5),p95:percentile(.95),max:percentile(1)};
};
export async function apiAudit(base) {
  const {check}=suite("api-results.json");
  const code=room();
  await check("SQLite diagnosis, valid correction and analytics",async()=>{
    const initial=await post(base,"teacher/analytics",{},code);
    assert.equal(initial.body.total,0);
    const diagnosis=await post(base,"diagnose",{work:testWork},code);
    assert.equal(diagnosis.status,200);
    assert.equal(diagnosis.body.index,1);
    const fix=await post(base,"verify-step",
      {work:testWork,fix:"4x+24=40",id:diagnosis.body.id},code);
    assert.deepEqual(fix.body,{valid:true});
    const after=await post(base,"teacher/analytics",{},code);
    assert.equal(after.body.total,1);
    assert.equal(after.body.rate,100);
    assert.equal(after.body.temporary,false);
    await writeFile(new URL("persistence-fixture.json",import.meta.url),
      JSON.stringify({code,total:after.body.total,rate:after.body.rate}));
    return {diagnosisMs:diagnosis.ms, verifyMs:fix.ms, analyticsMs:after.ms};
  });
  await check("Judge diagnosis is isolated from real class totals",async()=>{
    const before=await post(base,"teacher/analytics",{},code);
    const response=await post(base,"diagnose",{work:testWork,judge:true},code);
    assert.equal(response.status,200);
    const after=await post(base,"teacher/analytics",{},code);
    assert.deepEqual(after.body,before.body);
  });
  await check("Blank class label, blank math and oversized API image are rejected",async()=>{
    const invalid=await Promise.all([
      post(base,"diagnose",{work:testWork},""),
      post(base,"diagnose",{work:[" "]}),
      post(base,"scan",{image:"data:image/jpeg;base64,"+"A".repeat(3600000)}),
    ]);
    assert.deepEqual(invalid.map(r=>r.status),[400,400,400]);
    return invalid.map(({status,ms})=>({status,ms}));
  });
  await check("Eight concurrent ordinary submissions are recorded consistently",async()=>{
    const group=room();
    const series=await Promise.all(Array.from({length:8},(_,i)=>
      post(base,"diagnose",{work:[`${31+i}+7`,String(39+i)]},group)));
    assert.ok(series.every(r=>r.status===200));
    assert.equal(new Set(series.map(r=>r.body.id)).size,8);
    const data=await post(base,"teacher/analytics",{},group);
    assert.equal(data.body.total,8);
    return stats(series);
  });
  await check("A resubmission does not double-count the same unchanged worksheet",async()=>{
    const group=room();
    const a=await post(base,"diagnose",{work:testWork},group);
    const b=await post(base,"diagnose",{work:testWork},group);
    assert.equal(a.status,200);
    assert.equal(b.status,200);
    const data=await post(base,"teacher/analytics",{},group);
    assert.equal(data.body.total,1,"A duplicate diagnosis changes the analytics total");
  });
  await check("Timing baseline for ordinary practice and aggregate reads",async()=>{
    const practice=[], analytics=[];
    for(let i=0;i<12;i++){
      practice.push(await post(base,"practice/generate",{skill:0,p:0.2},code));
      analytics.push(await post(base,"teacher/analytics",{},code));
    }
    assert.ok([...practice,...analytics].every(r=>r.status===200));
    return {practice:stats(practice),analytics:stats(analytics)};
  });
}
export async function persistence(base) {
  const {check}=suite("persistence-results.json");
  await check("SQLite event and resolution survive process restart",async()=>{
    const {code,total,rate}=JSON.parse(await readFile(new URL("persistence-fixture.json",import.meta.url),"utf8"));
    const result=await post(base,"teacher/analytics",{},code);
    assert.equal(result.status,200);
    assert.equal(result.body.total,total);
    assert.equal(result.body.rate,rate);
    assert.equal(result.body.temporary,false);
    return {total,rate,ms:result.ms};
  });
}
export async function makeStub() {
  const state={mode:"healthy",calls:[]};
  const server=createServer(async(req,res)=>{
    const body=[];
    for await(const chunk of req) body.push(chunk);
    const data=JSON.parse(Buffer.concat(body).toString()||"{}");
    const answer=(status,value)=>{
      if(res.destroyed) return;
      res.writeHead(status,{"Content-Type":"application/json"});
      res.end(JSON.stringify(value));
    };
    if(req.url.startsWith("/rest/")){
      state.calls.push({type:"db",path:req.url});
      if(state.mode==="db-outage") return answer(503,{message:"synthetic outage"});
      if(req.url.endsWith("record_scan")) return answer(200,crypto.randomUUID());
      return answer(200,[]);
    }
    const instruction=data.messages[0].content;
    const image=data.messages[1].content.some(block=>block.type==="image_url");
    state.calls.push({type:"model",image,hasSyntheticCredential:
      req.headers.authorization==="Bearer synthetic-audit-key"});
    if(state.mode==="timeout") return;
    if(state.mode==="invalid-provider") return answer(200,{choices:[]});
    const value=image ? {lines:[{latex:"4(x+6)=40",box:[0,0,1,0.2],confidence:0.9}]}
      : instruction.includes("Choose direct") ? {tone:0}
      : instruction.includes("Classify only") ? {skill:0}
      : {index:1};
    return answer(200,{choices:[{message:{content:JSON.stringify(value)}}]});
  });
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  return {state,url:"http://127.0.0.1:"+server.address().port,
    close:async()=>{server.closeAllConnections(); await new Promise(resolve=>server.close(resolve));}};
}
export async function remoteAudit(base,stub) {
  const {check,rows}=suite("mock-results.json");
  await check("Mock remote diagnosis uses three requests and approved hints",async()=>{
    const result=await post(base,"diagnose",{work:testWork},room());
    assert.equal(result.status,200);
    assert.equal(result.body.passed,true);
    assert.equal(result.body.hints.length,3);
    assert.equal(stub.state.calls.filter(row=>row.type==="model").length,3);
    return {status:result.status,ms:result.ms};
  });
  await check("Mock vision contract accepts a synthetic image",async()=>{
    const data="data:image/jpeg;base64,AA==";
    const result=await post(base,"scan",{image:data});
    assert.equal(result.status,200);
    assert.equal(result.body.lines[0].latex,"4(x+6)=40");
    assert.ok(stub.state.calls.some(r=>r.image&&r.hasSyntheticCredential));
    return {status:result.status,ms:result.ms};
  });
  await check("Server credential marker stays out of HTML and first-party scripts",async()=>{
    const html=await (await fetch(base)).text();
    const paths=[...new Set([...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(([,path])=>path))]
      .filter(path=>path.startsWith("/_next/"));
    assert.ok(paths.length);
    const contents=await Promise.all(paths.map(path=>fetch(base+path).then(response=>response.text())));
    assert.ok([html,...contents].every(content=>!content.includes("synthetic-audit-key")));
    return {files:paths.length, firstPartyOnly:true};
  });
  for(const [mode,path,data] of [
    ["invalid-provider","diagnose",{work:testWork}],
    ["db-outage","teacher/analytics",{}],
    ["timeout","diagnose",{work:testWork}],
  ]){
    await check("Service failure classified as server error: "+mode,async()=>{
      stub.state.mode=mode;
      try {
        const result=await post(base,path,data);
        assert.ok(result.status>=500,JSON.stringify(result));
        return result;
      } finally { stub.state.mode="healthy"; }
    });
  }
  return rows;
}

if(process.argv[1]===fileURLToPath(import.meta.url)) await apiAudit(process.argv[2]);
