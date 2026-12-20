import assert from "node:assert/strict";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const base = new URL(process.argv[2] || "http://127.0.0.1:3278");
assert.equal(base.hostname, "127.0.0.1");
const browser = await chromium.launch({
  args: ["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]
});
const screenshots = new URL("../playwright/", import.meta.url);
await mkdir(screenshots, { recursive: true });
const results = [];
const origin = base.origin;
const visit = (p, path) => p.goto(origin + path);
const button = (p, name) => p.getByRole("button", { name, exact: true });
const text = (p, name) => p.getByText(name, { exact: true });
const capture = (p, name) => p.screenshot({
  path: fileURLToPath(new URL(name + ".png", screenshots)), fullPage: true
});
async function check(name, fn, settings = {}) {
  const context = await browser.newContext(settings);
  const p = await context.newPage();
  p.setDefaultTimeout(5000);
  const pageErrors = [];
  p.on("pageerror", error => pageErrors.push(error.message));
  const start = performance.now();
  try {
    const detail = await fn(p, context);
    assert.deepEqual(pageErrors, []);
    results.push({ name, status:detail?.blocked ? "blocked" : "pass", ms: performance.now()-start, detail });
  } catch (error) {
    const screenshot = name.toLowerCase().replace(/[^a-z0-9]+/g,"-");
    await capture(p,screenshot).catch(()=>{});
    results.push({ name,status:"fail",ms:performance.now()-start,
      detail:String(error),pageErrors,screenshot: screenshot+".png" });
  } finally {
    await context.close();
    console.log(JSON.stringify(results.at(-1)));
  }
}

const sizes = [{ width:1440,height:900 },{ width:768,height:1024 },{ width:375,height:812 }];
for (const viewport of sizes) {
  await check("Route health, layout and accessibility at " + viewport.width, async p => {
    const views=[];
    for (const path of ["/","/practice","/teacher","/impact","/compare","/review","/?judge=1"]) {
      const start=performance.now();
      const response=await visit(p,path);
      assert.equal(response.status(),200,path);
      await p.locator("main h1").first().waitFor();
      if (path==="/teacher") await button(p,"Export CSV").waitFor();
      if (path==="/practice") await p.getByLabel("Your answer").waitFor();
      views.push(await p.evaluate(({path,elapsed})=>{
        const nav=performance.getEntriesByType("navigation")[0];
        return {path,elapsed,ttfb:nav.responseStart,domContentLoaded:nav.domContentLoadedEventEnd,
          scrollWidth:document.documentElement.scrollWidth,
          title:document.querySelector("main h1").textContent.trim()};
      },{path,elapsed:performance.now()-start}));
      if (views.at(-1).scrollWidth>viewport.width) await capture(p,"overflow-"+viewport.width+"-"+path.replace(/[^a-z]/g,""));
    }
    assert.ok(views.every(v=>v.scrollWidth<=viewport.width),JSON.stringify(views));
    return views;
  },{viewport});
}

await check("Workspace upload, rotate, edit, hints and correction", async (p,ctx)=>{
  await ctx.addInitScript(()=>localStorage.setItem("room","QA-AUDIT-UI"));
  const browserScan=[];
  p.on("request",r=>{if(r.url().endsWith("/api/scan"))browserScan.push(r.url());});
  await visit(p,"/");
  const png=Buffer.from(await p.evaluate(()=>{
    const c=document.createElement("canvas");c.width=200;c.height=100;
    const g=c.getContext("2d");g.fillStyle="white";g.fillRect(0,0,200,100);
    g.fillStyle="black";g.font="24px sans-serif";g.fillText("4(x + 6) = 40",5,50);
    return c.toDataURL().split(",")[1];
  }),"base64");
  const pending=p.waitForEvent("filechooser");
  await button(p,"Upload image").click();
  await (await pending).setFiles({name:"synthetic.png",mimeType:"image/png",buffer:png});
  await p.getByAltText("Submitted math").waitFor();
  await button(p,"Rotate").click();
  await p.waitForFunction(()=>{
    const image=document.querySelector("img[alt='Submitted math']");
    return image?.naturalWidth===100&&image?.naturalHeight===200;
  });
  const work=["4(x + 6) = 40","4x + 6 = 40"];
  for (const [i,line] of work.entries()) await p.getByLabel("Step "+(i+1),{exact:true}).fill(line);
  await button(p,"Check steps").click();
  for (let i=1;i<=3;i++) await button(p,`Hint ${i} of 3`).click();
  assert.equal(await p.getByRole("button",{name:/Hint \d of 3/}).count(),0);
  const fix=p.getByLabel("Fix Step 2");
  const retry = p.waitForResponse(r=>r.url().endsWith("/api/verify-step"));
  await fix.fill("4x+6=40"); await fix.press("Enter");
  assert.equal((await (await retry).json()).valid,false);
  await fix.fill("4x+24=40"); await fix.press("Enter");
  await p.getByText(/You corrected step/).waitFor();
  await button(p,"Continue with my correction").click();
  assert.equal(await p.getByLabel("Step 2",{exact:true}).inputValue(),"4x+24=40");
  assert.equal(browserScan.length,0);
});

await check("Oversized image is rejected before scan", async p=>{
  await visit(p,"/");
  await p.locator('input[type="file"]').first().setInputFiles({
    name:"oversized.png",mimeType:"image/png",buffer:Buffer.alloc(10*1024*1024+1),
  });
  await p.getByText("Choose a JPG, PNG or WebP up to 10 MB.").waitFor();
  assert.equal(await p.getByAltText("Submitted math").count(),0);
});

await check("Camera opens with a synthetic device and captures", async p=>{
  await visit(p,"/");
  const setup=await p.evaluate(async()=>{
    try {
      const stream=await navigator.mediaDevices.getUserMedia({video:true});
      stream.getTracks().forEach(track=>track.stop());
      return {available:true};
    } catch(error) {
      return {available:false,error:error.name+": "+error.message};
    }
  });
  if(!setup.available) {
    await button(p,"Use camera").click();
    await p.getByText(/Camera unavailable/).waitFor();
    return {blocked:true,detail:setup.error,fallbackStatus:"Camera error shown"};
  }
  await button(p,"Use camera").click();
  await p.waitForFunction(()=>document.querySelector("video")?.videoWidth>0);
  await button(p,"Take photo").click();
  await p.getByAltText("Submitted math").waitFor();
},{permissions:["camera"]});

await check("Camera interface captures from a controlled canvas stream",async (p,ctx)=>{
  await ctx.addInitScript(()=>{
    navigator.mediaDevices.getUserMedia=async()=>{
      const canvas=document.createElement("canvas");
      canvas.width=320;
      canvas.height=180;
      const graphics=canvas.getContext("2d");
      const paint=()=>{
        graphics.fillStyle="white";
        graphics.fillRect(0,0,320,180);
        graphics.fillStyle="black";
        graphics.fillText("4(x+6)=40",20,40);
      };
      paint();
      const interval=setInterval(paint,100);
      const stream=canvas.captureStream(10);
      const track=stream.getVideoTracks()[0];
      const stop=track.stop.bind(track);
      track.stop=()=>{clearInterval(interval);stop();};
      return stream;
    };
  });
  await visit(p,"/");
  await button(p,"Use camera").click();
  await p.waitForFunction(()=>document.querySelector("video")?.videoWidth===320);
  await button(p,"Cancel").click();
  assert.equal(await button(p,"Take photo").isVisible(),false);
  await button(p,"Use camera").click();
  await p.waitForFunction(()=>document.querySelector("video")?.videoWidth===320);
  await button(p,"Take photo").click();
  await p.getByAltText("Submitted math").waitFor();
});

await check("Spanish, skip link and accessibility settings persist",async p=>{
  await visit(p,"/");
  await p.keyboard.press("Tab");
  assert.equal(await p.locator(":focus").textContent(),"Skip to content");
  await p.keyboard.press("Enter");
  assert.equal(new URL(p.url()).hash,"#content");
  await button(p,"Español").click();
  await button(p,"Alto contraste").click();
  await button(p,"Texto grande").click();
  await p.getByRole("link",{name:"Práctica",exact:true}).click();
  await p.getByRole("heading",{name:"Práctica adaptativa"}).waitFor();
  assert.equal(await p.locator("html").getAttribute("lang"),"es");
  assert.match(await p.locator("html").getAttribute("class"),/contrast/);
  assert.match(await p.locator("html").getAttribute("class"),/largeText/);
  await p.getByRole("link",{name:"Docente",exact:true}).click();
  await button(p,"Exportar CSV").waitFor();
  await button(p,"Generar actividad").click();
  await text(p,"Actividad de cinco minutos").waitFor();
  await capture(p,"spanish-teacher-warmup");
});

await check("Project film plays and the transcript opens",async p=>{
  await visit(p,"/impact#video");
  await p.locator("video[controls]").waitFor();
  await p.locator("video[controls]").evaluate(async video=>{
    video.muted=true;
    await video.play();
  });
  await p.waitForFunction(()=>document.querySelector("video").currentTime>0.2);
  await capture(p,"project-film-playback");
  const captionsTracks=await p.locator("video track").count();
  const response=await p.request.get(origin+"/walkthrough.txt");
  assert.equal(response.status(),200);
  assert.match(await response.text(),/^00:00\s+Same wrong answer/);
  return {captionsTracks, note:"The recording script burns English caption text into the video"};
});

await check("Practice offline recovery and reload",async (p,ctx)=>{
  await visit(p,"/practice");
  await p.getByLabel("Your answer").fill("999");
  await ctx.setOffline(true);
  await button(p,"Check").click();
  await button(p,"Retry").waitFor();
  await ctx.setOffline(false);
  await button(p,"Retry").click();
  await p.waitForFunction(()=>localStorage.getItem("activeSession")!==null);
  const record=await p.evaluate(()=>JSON.parse(localStorage.getItem("activeSession")));
  assert.equal(record.attempts,1);
  await p.reload();
  await p.getByLabel("Your answer").waitFor();
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("activeSession")).attempts),1);
});

await check("Practice handles blocked browser storage and signals temporary progress", async (p,ctx)=>{
  await ctx.addInitScript(()=>{
    for (const method of ["getItem","setItem"]) Storage.prototype[method]=()=>{
      throw new DOMException("Synthetic blocked storage","SecurityError");
    };
  });
  await visit(p,"/practice");
  await p.getByLabel("Your answer").fill("999");
  await button(p,"Check").click();
  await p.getByText(/progress will last for this visit/i).waitFor();
});

await check("Retrial after a 400 upstream-style failure offers Retry", async p=>{
  await p.route("**/api/practice/generate",route=>route.fulfill({
    status:400, json:{error:"Could not process this request. Please retry."}
  }),{times:1});
  await visit(p,"/practice");
  await text(p,"Could not process this request. Please retry.").waitFor();
  assert.equal(await button(p,"Retry").count(),1,"The message promises a retry but the UI omits the button");
});

await check("Unexpected JSON shape in practice leaves a recovery path", async p=>{
  await p.route("**/api/practice/generate",route=>route.fulfill({
    status:200, json:{unexpected:true}
  }),{times:1});
  await visit(p,"/practice");
  await button(p,"Retry").waitFor();
});

await check("Preview scratchpad symbols agree with the validator",async p=>{
  await visit(p,"/practice");
  if (!await button(p,"Plus or minus").count()) {
    await p.getByLabel("Your answer").waitFor();
    if (!await button(p,"Plus or minus").count()) return;
  }
  if (await button(p,"Plus or minus").isDisabled()) return;
  await p.getByLabel("Your answer").fill("2");
  await button(p,"Plus or minus").click();
  await p.getByLabel("Your answer").press("End");
  await p.getByLabel("Your answer").press("2");
  const response=p.waitForResponse(r=>r.url().endsWith("/api/practice/submit"));
  await button(p,"Check").click();
  const status=(await response).status();
  if(status===422) await text(p,"Enter one number or calculation. Check parentheses and denominators.").waitFor();
  assert.notEqual(status,422,"The final-answer toolbar inserts a symbol the numeric validator rejects");
});

await check("Teacher 7-day CSV and same-class totals",async (p,ctx)=>{
  await ctx.addInitScript(()=>localStorage.setItem("room","QA-AUDIT-UI"));
  await visit(p,"/teacher");
  await p.getByText(/QA-AUDIT-UI · Anonymous submissions/).waitFor();
  const download=p.waitForEvent("download");
  await button(p,"Export CSV").click();
  const csv=await readFile(await (await download).path(),"utf8");
  assert.match(csv,/Misconception,Count,Percentage/);
  assert.equal(csv.trim().split(/\r?\n/).length,18);
});

await check("Class menu persists an ordinary class switch and handles empty data",async p=>{
  await visit(p,"/teacher");
  await button(p,"Demo class").click();
  const field=p.getByLabel("Class code",{exact:true});
  await field.fill("bad code");
  assert.equal(await field.evaluate(input=>input.checkValidity()),false);
  const code="QA-MENU-"+crypto.randomUUID().slice(0,7).toUpperCase();
  await field.fill(code.toLowerCase());
  await button(p,"Switch class").click();
  await p.getByText(new RegExp(code+" · Anonymous submissions")).waitFor();
  await button(p,"Export CSV").waitFor();
  assert.equal(await button(p,"Generate warm-up").isDisabled(),true);
  assert.equal(await p.evaluate(()=>localStorage.getItem("room")),code);
});

await check("Whiteboard pen, eraser, undo, clear and scan",async p=>{
  await visit(p,"/");
  await button(p,"Draw / Whiteboard").click();
  const canvas=p.locator("canvas");
  const stroke=async()=>{
    await canvas.scrollIntoViewIfNeeded();
    const box=await canvas.boundingBox();
    await p.mouse.move(box.x+40,box.y+35);
    await p.mouse.down();
    await p.mouse.move(box.x+100,box.y+65,{steps:6});
    await p.mouse.up();
  };
  const ink = () => canvas.evaluate(el=>{
    const pixels=el.getContext("2d").getImageData(0,0,el.width,el.height).data;
    let count=0;
    for(let i=3;i<pixels.length;i+=4) if(pixels[i]>128) count++;
    return count;
  });
  await button(p,"Pen").click();
  await stroke();
  const drawing=await ink();
  assert.ok(drawing>0);
  await button(p,"Eraser").click();
  await stroke();
  assert.equal(await ink(),0);
  await button(p,"Undo").click();
  const restored=await ink();
  assert.ok(Math.abs(restored-drawing)/drawing<0.2,"Undo restores the stroke within rasterization tolerance");
  await button(p,"Clear").click();
  assert.equal(await ink(),0);
  assert.equal(await button(p,"Scan work").isDisabled(),true);
  await button(p,"Pen").click();
  await stroke();
  await button(p,"Scan work").click();
  await p.getByAltText("Submitted math").waitFor();
});

await check("Reasoning Lab replay and next pair reset line selections",async p=>{
  await visit(p,"/compare");
  await button(p,"See the steps").click();
  await p.locator("button.pathLine").first().click();
  await p.locator("button.pathLine").last().click();
  await button(p,"Reveal diagnoses").click();
  assert.equal(await p.locator(".pathFeedback").count(),2);
  await button(p,"Replay").click();
  assert.equal(await p.locator(".pathFeedback").count(),0);
  assert.equal(await p.locator(".hiddenStep").count(),2);
  await button(p,"See the steps").click();
  await button(p,"Reveal diagnoses").click();
  await button(p,"Next pair").click();
  assert.equal(await p.locator(".hiddenStep").count(),2);
});

await check("Accessibility settings keep mobile practice and review within the viewport",async p=>{
  await visit(p,"/");
  await button(p,"Español").click();
  await button(p,"Alto contraste").click();
  await button(p,"Texto grande").click();
  for(const path of ["/","/practice","/review","/compare","/teacher","/impact"]){
    await visit(p,path);
    await button(p,"Alto contraste").waitFor();
    const width=await p.evaluate(()=>document.documentElement.scrollWidth);
    if(width>375) await capture(p,"es-accessibility-overflow-"+path.replace(/[^a-z]/g,""));
    assert.ok(width<=375,`Horizontal overflow on ${path}: ${width}px`);
  }
},{viewport:{width:375,height:812}});

await check("All practice skill buttons, topic filters and editor symbols",async p=>{
  await visit(p,"/practice");
  const answer=p.getByLabel("Your answer");
  await answer.waitFor();
  const names=await p.locator(".skills button span").allTextContents();
  assert.equal(names.length,48);
  for(const name of names){
    await p.locator(".skills button").filter({has:text(p,name)}).click();
    await answer.waitFor();
    assert.equal(await p.locator(".mastery h2").textContent(),name);
    assert.equal(await p.locator(".equation .katex").count(),1);
  }
  const topics=p.locator(".topicbar select").first();
  for(let i=0;i<14;i++){
    await topics.selectOption(String(i));
    await answer.waitFor();
    assert.equal(await p.locator(".skills button").count(),await p.locator(".topicbar select").last().locator("option").count());
  }
  await topics.selectOption("-1");
  await button(p,"How mastery changes").click();
  await p.getByRole("tooltip").waitFor();
  const symbols=await p.locator(".symbols button").all();
  assert.equal(symbols.length,10);
  for(const symbol of symbols){
    await answer.fill("");
    await symbol.click();
    assert.ok((await answer.inputValue()).length>0);
  }
  await p.locator("button.quiet").click();
  await p.locator("button.quiet").click();
  assert.equal(await p.locator(".scratch").count(),0);
  return {skills:names.length,groups:14,symbols:symbols.length};
});

await check("Notebook edits, language switch, internal links and tour exit",async p=>{
  await visit(p,"/");
  await button(p,"Draw / Whiteboard").click();
  await button(p,"Image upload").click();
  await button(p,"Type steps").click();
  await button(p,"Add line").click();
  await button(p,"Remove step 3").click();
  await p.getByLabel("Step 1",{exact:true}).fill("15-(-2)");
  await p.getByLabel("Step 2",{exact:true}).fill("17");
  await button(p,"Check steps").click();
  await p.getByText(/No error detected/).waitFor();
  await button(p,"← Start over").click();
  await p.locator(".quickstart a").first().click();
  for(const sample of await p.locator(".switchSample button").all()){
    await sample.click();
    assert.equal(await sample.getAttribute("aria-pressed"),"true");
  }
  await p.locator(".switchSample button").last().waitFor();
  await p.locator(".closeTour").click();
  await p.locator(".quickstart").waitFor();
  await p.getByRole("link",{name:"Test the AI"}).click();
  await p.locator("#evidence .scores").waitFor();
  await p.locator('a[href="#video"]').click();
  await p.locator('a[href="#evidence"]').click();
  await p.locator('a[href="/review"]').first().click();
  await p.locator(".blindWork").waitFor();
  await button(p,"Español").click();
  await button(p,"English").click();
  for(const path of ["/","/practice","/teacher","/impact"]){
    await p.locator('nav a[href="'+path+'"]').click();
    await p.waitForURL(origin+path);
  }
  await p.locator(".brand").click();
  await p.locator(".quickstart").waitFor();
});

await check("Teacher print button and clipboard denial fallback",async (p,ctx)=>{
  await ctx.addInitScript(()=>{
    window.print=()=>{window.auditPrinted=true};
    Object.defineProperty(navigator,"clipboard",{value:{writeText:async()=>{throw Error("Synthetic denial")}}});
  });
  await visit(p,"/teacher");
  await button(p,"Generate warm-up").click();
  await button(p,"Print").click();
  assert.equal(await p.evaluate(()=>window.auditPrinted),true);
  await button(p,"Copy").click();
  const fallback=p.getByLabel("Warm-up text");
  await fallback.focus();
  assert.match(await fallback.inputValue(),/5-minute warm-up/);
  assert.ok(await fallback.evaluate(el=>el.selectionEnd===el.value.length));
  await p.locator('a[href="/review"]').click();
  await p.locator(".blindWork").waitFor();
});

await check("Uncertain category remains distinct in the class report",async (p,ctx)=>{
  const code="QA-DEF-"+crypto.randomUUID().slice(0,7).toUpperCase();
  await ctx.addInitScript(value=>localStorage.setItem("room",value),code);
  await visit(p,"/");
  await button(p,"Class "+code).waitFor();
  await button(p,"Type steps").click();
  await p.getByLabel("Step 1",{exact:true}).fill("-13(16-x)=20");
  await p.getByLabel("Step 2",{exact:true}).fill("-208-x=20");
  await button(p,"Check steps").click();
  await p.getByText(/unsure why/).waitFor();
  await capture(p,"uncertain-work");
  await p.locator('nav a[href="/teacher"]').click();
  await button(p,"Export CSV").waitFor();
  await p.locator(".actionCard").waitFor();
  const top=await p.locator(".grid .card h2").nth(1).innerText();
  await button(p,"Generate warm-up").click();
  await p.locator(".warmup article").first().waitFor();
  assert.notEqual(top,"Arithmetic Check","Unknown operation was reported as arithmetic");
});

await check("Switching away from a demo worksheet while the camera is open stops capture",async p=>{
  await visit(p,"/");
  await button(p,"Use camera").click();
  await p.waitForFunction(()=>document.querySelector("video")?.videoWidth>0);
  await p.locator(".example").first().click();
  await button(p,"Check steps").waitFor();
  const state=await p.locator("video").evaluate(el=>el.srcObject?.getTracks()[0]?.readyState);
  assert.notEqual(state,"live","Camera still active in sample transcription");
},{permissions:["camera"]});

await browser.close();
await writeFile(new URL("browser-audit.json",import.meta.url),JSON.stringify(results,null,2)+"\n");
console.log(JSON.stringify({total:results.length,passed:results.filter(r=>r.status==="pass").length}));
