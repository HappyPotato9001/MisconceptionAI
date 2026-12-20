import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";

const root=new URL("../../",import.meta.url);
const output=(name)=>fileURLToPath(new URL(name,import.meta.url));
const base="http://127.0.0.1:3281";
const env={...process.env,NEXT_TELEMETRY_DISABLED:"1",
  DATABASE_URL:"file:./qa-audit.db",
  PLAYWRIGHT_BROWSERS_PATH:fileURLToPath(new URL("node_modules/.audit-browser",root)),
};
for(const key of ["AI_API_KEY","AI_BASE_URL","SUPABASE_URL","SUPABASE_PUBLISHABLE_KEY","VERCEL"]) delete env[key];
function run(name,args, overrides={}) {
  const stream=createWriteStream(output(name+".log"),{flags:"w"});
  const start=performance.now();
  const child=spawn(process.execPath,args,{
    cwd:fileURLToPath(root),env:{...env,...overrides},stdio:["ignore","pipe","pipe"],windowsHide:true
  });
  child.stdout.pipe(stream,{end:false});
  child.stderr.pipe(stream,{end:false});
  return {child,done:new Promise((resolve,reject)=>{
    child.on("error",reject);
    child.on("close",(exit,signal)=>{
      stream.end(()=>resolve({name,exit,signal,ms:performance.now()-start}));
    });
  })};
}
function startApp(name, url, overrides) {
  return run(name,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1",
    "--port",new URL(url).port],overrides);
}
async function ready(url) {
  let last;
  for(let i=0;i<24;i++) {
    try {
      const response=await fetch(url,{signal:AbortSignal.timeout(1500)});
      if(response.ok) return;
      last=response.status;
    } catch(error) { last=error.cause?.code||error.message; }
    await delay(350);
  }
  throw Error("Local server could not be reached: "+last);
}
const apps=[];
let stub;
try {
  let app=startApp("production-local",base);
  apps.push(app);
  await ready(base);
  console.log("Production server ready.");
  if (process.argv.includes("--follow-up")) {
    const extra=run("follow-up",["--import","tsx","output/audit/follow-up.mjs",base]);
    const result=await extra.done;
    console.log(JSON.stringify(result));
    process.exitCode=result.exit;
  } else if (process.argv.includes("--browser-only")) {
    const browser = run("browser-audit",["output/audit/browser-audit.mjs",base]);
    const result = await browser.done;
    console.log(JSON.stringify(result));
    process.exitCode = result.exit;
  } else {
  const scripts=(await readdir(new URL("tests/",root))).filter(name=>name.endsWith(".mjs")).sort();
  const legacy=async ()=>{
    const results=[];
    for(const name of scripts) {
      const task=run("browser-"+name.slice(0,-4),["--import","tsx","tests/"+name,base]);
      const result=await task.done;
      console.log(JSON.stringify(result));
      results.push(result);
      await writeFile(output("existing-browser.json"),JSON.stringify(results,null,2)+"\n");
    }
    return results;
  };
  const browser = run("browser-audit",["output/audit/browser-audit.mjs",base]);
  const remote=async()=>{
    const {makeStub,remoteAudit} = await import("./api-audit.mjs");
    stub=await makeStub();
    const url="http://127.0.0.1:3282";
    const mock=startApp("production-mock",url,{
      AI_API_KEY:"synthetic-audit-key", AI_BASE_URL:stub.url,
      SUPABASE_URL:stub.url,SUPABASE_PUBLISHABLE_KEY:"synthetic-audit-db-key",
    });
    apps.push(mock);
    await ready(url);
    return remoteAudit(url,stub);
  };
  const apiWorker=run("api-audit",["output/audit/api-audit.mjs",base]);
  const all=await Promise.allSettled([legacy(),browser.done,apiWorker.done,remote()]);
  all.forEach(result=>console.log(JSON.stringify(result,
    (key,value)=>value instanceof Error ? String(value.stack) : value)));
  // Restart only after every browser case has finished.
  app.child.kill(); await app.done;
  app=startApp("production-restarted",base); apps.push(app);
  await ready(base);
  const { persistence } = await import("./api-audit.mjs");
  await persistence(base);
  }
} finally {
  for(const app of apps) if(app.child.exitCode===null)app.child.kill();
  await Promise.allSettled(apps.map(app=>app.done));
  if(stub) await stub.close();
}
