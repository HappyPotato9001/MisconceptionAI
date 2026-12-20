import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { numeric } from "../../lib/math.ts";
import { DemoProvider } from "../../lib/provider.ts";
import { DatabaseSync } from "node:sqlite";

const base = process.argv[2];
assert.equal(base,"http://127.0.0.1:3281");
const output = name => fileURLToPath(new URL(name,import.meta.url));
const browser=await chromium.launch();
const tutor=new DemoProvider();
const results=[];
async function test(name,fn) {
  const details={};
  try {
    await fn(details);
    results.push({name,status:"pass",details});
  } catch(error) {
    results.push({name,status:"fail",details,error:error.message});
  }
  await writeFile(output("follow-up.json"),JSON.stringify(results,null,2));
  console.log(JSON.stringify(results.at(-1)));
}
try {
  await test("SQLite diagnosis records exclude worksheet text and images",async details=>{
    const db=new DatabaseSync(output("../../prisma/qa-audit.db"),{readOnly:true});
    try {
      details.columns=db.prepare("PRAGMA table_info(Diagnosis)").all().map(row=>row.name);
      details.syntheticRows=db.prepare("SELECT COUNT(*) AS n FROM Diagnosis WHERE classCode LIKE 'QA-%'").get().n;
      assert.ok(details.syntheticRows>0);
      assert.deepEqual(details.columns.sort(),["classCode","createdAt","id","resolved","skill"]);
    } finally { db.close(); }
  });
  const repairs=[
    [["19+7=27"],"19+7=26",true],
    [["4(y+7)=48","4y+7=48"],"y=5",true],
    [["4(y+7)=48","4y+7=48"],"y+7=12",true],
    [["4(y+7)=48","4y+7=48"],"4(y+7)=48",false],
    [["15+4","21"],"19",true],
    [["13-6","8"],"13-6=7",true],
    [["13-6","8"],"7=7",true],
    [["5+3=9"],"5+3=5+3",false],
    [["7x+4=25","7x=25"],"7x+4=25+0",false],
    [["5/6+1/4","6/10"],"13/12",true],
    [["2x=10","x=4"],"x^2=25",false],
    [["3x+9=27","3x=27"],"3x=18",true],
    [["19+7=28"],"26=26",false],
    [["2(3x+7)=16","6x+7=16"],"6x+14=16",true],
    [["11+4","20"],"12+4",false],
    [["x+1=8","x=8"],"x=7",true],
  ];
  for (const [work,fix,expected] of repairs) {
    await test("Correction "+work.join(" → ")+" revised to "+fix,async details=>{
      Object.assign(details,{work,fix,expected,actual:await tutor.verify(work,fix)});
      assert.equal(details.actual,expected);
    });
  }
  const p=await browser.newPage({viewport:{width:1280,height:900}});
  p.setDefaultTimeout(9000);
  await p.goto(base+"/practice",{waitUntil:"networkidle"});
  for (const [source,target] of [["3/2^2",0.75],["3^2/4",2.25],["1.5/2",0.75]]) {
    await test("Practice preview matches "+source,async details=>{
      const field=p.getByLabel("Your answer");
      await field.fill(source);
      await field.scrollIntoViewIfNeeded();
      const name="preview-"+source.replace(/\W/g,"-")+".png";
      details.numericValue=numeric(source);
      details.latex=await p.locator(".answer .katex annotation").textContent();
      details.screenshot=name;
      await p.locator("#answer").screenshot({path:output("../playwright/"+name)});
      assert.equal(details.numericValue,target);
      const invalid=["\\frac{3}{2}^{2}","3^\\frac{2}{4}","1.\\frac{5}{2}"];
      assert.ok(!invalid.includes(details.latex),"Displayed grouping differs from the expression evaluated");
    });
  }
  await test("Refresh preserves work in progress",async details=>{
    await p.goto(base+"/practice?skill=3",{waitUntil:"networkidle"});
    await p.locator("button.quiet").click();
    await p.getByLabel("Step 1",{exact:true}).fill("7+2*3");
    await p.getByLabel("Your answer").fill("13");
    await p.reload({waitUntil:"networkidle"});
    details.answer=await p.getByLabel("Your answer").inputValue();
    details.scratchpadVisible=await p.locator(".scratch").isVisible();
    assert.equal(details.answer,"13");
    assert.ok(details.scratchpadVisible);
  });
  await test("Switching classes preserves isolation of browser progress",async details=>{
    await p.goto(base+"/practice?skill=0",{waitUntil:"networkidle"});
    const prior=()=>p.getByRole("progressbar",{name:"Mastery"}).getAttribute("aria-valuenow");
    details.initial=await prior();
    await p.getByLabel("Your answer").fill("999");
    await p.getByLabel("Your answer").press("Enter");
    await p.locator(".delta").waitFor();
    details.previousClass=await prior();
    await p.locator("button.room").click();
    await p.getByLabel("Class code").fill("QA-COOKIE-FREE");
    await p.getByRole("button",{name:"Switch class"}).click();
    await p.locator("button.room").filter({hasText:"QA-COOKIE-FREE"}).waitFor();
    await p.getByLabel("Your answer").waitFor();
    details.newClass=await prior();
    assert.equal(details.initial,details.newClass);
  });
  await test("Repeating the problem on both sides should not earn progress credit",async details=>{
    await p.goto(base+"/",{waitUntil:"networkidle"});
    await p.getByRole("button",{name:"Type steps"}).click();
    await p.getByLabel("Step 1",{exact:true}).fill("5+3=9");
    await p.getByRole("button",{name:"Remove step 2"}).click();
    await p.getByRole("button",{name:"Check steps"}).click();
    await p.getByLabel("Fix Step 1").fill("5+3=5+3");
    const response=p.waitForResponse(r=>r.url().endsWith("/verify-step"));
    await p.getByRole("button",{name:"Check fix"}).click();
    details.result=await (await response).json();
    if(details.result.valid){
      await p.getByText(/You corrected step/).waitFor();
      await p.locator("main").screenshot({path:output("../playwright/self-equality.png")});
    }
    assert.equal(details.result.valid,false);
  });
} finally {
  await browser.close();
}
