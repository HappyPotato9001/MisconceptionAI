import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const out = fileURLToPath(new URL('.', import.meta.url));
const root = process.env.QA_SNAPSHOT_ROOT || resolve(out, 'snapshot');
process.env.PLAYWRIGHT_BROWSERS_PATH = resolve(out, '../../node_modules/.audit-browser');
const moduleUrl = (name) => pathToFileURL(resolve(root, 'node_modules', name)).href;
const { chromium } = await import(moduleUrl('playwright/index.mjs'));
const { PrismaClient } = await import(moduleUrl('@prisma/client/default.js'));
const database = process.env.QA_DB_URL ?? 'file:./qa-rc-fixes.db';
const base = 'http://127.0.0.1:3311';
const remoteBase = 'http://127.0.0.1:3312';
const unavailableBase = 'http://127.0.0.1:3313';
const mockBase = 'http://127.0.0.1:3314';
const browserOnly = process.argv.includes('--browser-only');
const apiOnly = process.argv.includes('--api-only');
const runId = randomBytes(3).toString('hex').toUpperCase();
const suite = browserOnly ? 'browser' : apiOnly ? 'api' : 'release';
const results = [];
await mkdir(resolve(out, 'screenshots'), { recursive: true });
const fixtures = [];
function member(room, name, role = 'student') {
  const credential = randomBytes(32).toString('base64url');
  fixtures.push({room, member: name, role, digest: createHash('sha256').update(credential).digest('hex')});
  return { room, name, credential };
}
const learner = member('RC-A-'+runId, 'student-alpha');
const teacher = member(learner.room, 'teacher-alpha', 'teacher');
const browserLearner = member(learner.room, 'browser-learner');
const secondSameRoom = member(learner.room, 'second-same-room');
const other = member('RC-B-'+runId, 'student-beta');
const otherTeacher = member(other.room, 'teacher-beta', 'teacher');
const quota = member('RC-Q-'+runId, 'quota-learner');
const remoteStudent = member('RC-M-'+runId, 'model-learner');
const remoteTeacher = member(remoteStudent.room, 'model-teacher', 'teacher');
const remoteErrors = member(remoteStudent.room, 'failure-learner');
const cleanEnv = { ...process.env };
for (const key of ['SUPABASE_URL','SUPABASE_SECRET_KEY','AI_API_KEY','AI_BASE_URL','VERCEL','APP_ORIGIN'])
  delete cleanEnv[key];
const env = {
  ...cleanEnv, DATABASE_URL: database, NEXT_TELEMETRY_DISABLED: '1',
  CLASSROOM_SESSION_SECRET: randomBytes(32).toString('base64url'),
  CLASSROOM_MEMBERS_JSON: JSON.stringify(fixtures),
};
const active = new Set();
async function launch(url, overrides = {}) {
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', new URL(url).port],
    { cwd: root, env: {...env, ...overrides}, stdio: ['ignore','pipe','pipe'], windowsHide: true });
  let output = '';
  child.stdout.on('data', (line) => output += line);
  child.stderr.on('data', (line) => output += line);
  const done = once(child, 'close');
  const stop = async () => {
    if (child.exitCode === null) child.kill();
    await done;
    active.delete(stop);
    await writeFile(resolve(out, suite + '-server-' + new URL(url).port + '.log'), output);
  };
  active.add(stop);
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(url, {signal: AbortSignal.timeout(1000)})).ok) return stop;
    } catch {}
    if (child.exitCode !== null) break;
    await sleep(350);
  }
  await stop();
  throw Error('Production server failed to start ' + output);
}
async function post(origin, path, body = {}, room = 'DEMO', cookie) {
  const start = performance.now();
  const response = await fetch(origin+'/api/'+path, {
    method: 'POST', headers: {'Content-Type': 'application/json', ...(cookie ? {cookie} : {})},
    body: JSON.stringify(path.startsWith('classroom/') ? body : {classCode: room, ...body}),
    signal: AbortSignal.timeout(23000),
  });
  return { status: response.status, body: await response.json(),
    cookie: response.headers.get('set-cookie')?.split(';')[0],
    retryAfter: response.headers.get('retry-after'), ms: Math.round(performance.now()-start) };
}
async function join(origin, person) {
  const {status,cookie} = await post(origin, 'classroom/join', {room: person.room, credential: person.credential});
  assert.equal(status, 200);
  assert.ok(cookie);
  return cookie;
}
function roomPost(origin, path, person, cookie, body) {
  return post(origin, path, body, person.room, cookie);
}
async function check(id, name, fn, page) {
  const start = performance.now();
  let result;
  try { result = {id,name,status:'pass',detail:await fn()}; }
  catch (error) {
    result = {id,name,status:'fail',detail:String(error.stack)};
    if (page && !page.isClosed()) {
      result.screenshot = 'screenshots/' + id + '-failure.png';
      await page.screenshot({path:resolve(out,result.screenshot),fullPage:true,timeout:5000}).catch(() => {});
    }
  }
  result.ms = Math.round(performance.now()-start);
  results.push(result);
  await writeFile(resolve(out,suite+'-checks.json'),JSON.stringify(results,null,2)+'\n');
  console.log(JSON.stringify(result));
  return result;
}
const work = ['7(x+13)=154','7x+13=154'];
const fix = '7x+91=154';
const ambiguous = ['23(x+11)=187','7x-13=5'];
const jpeg = 'data:image/jpeg;base64,/9j/2Q==';
let mockMode = 'agree';
const mockCalls = [];
const mock = createServer(async (request,response) => {
  const parts = [];
  for await (const part of request) parts.push(part);
  if (request.url.startsWith('/rest/v1/')) {
    response.writeHead(503, {'Content-Type':'application/json'});
    response.end(JSON.stringify({error:'Synthetic database upstream offline'}));
    return;
  }
  const data = JSON.parse(Buffer.concat(parts).toString() || '{}');
  const vision = data.messages?.[1]?.content.some((part) => part.type==='image_url');
  mockCalls.push({ mode:mockMode, model:data.model, vision });
  if (mockMode === 'timeout') await sleep(14000);
  const content = vision ? JSON.stringify({lines:[{latex:'7(x+13)=154',box:[0.1,0.1,0.8,0.2],confidence:0.79}]}) :
    mockMode==='invalid' ? JSON.stringify({skill:'unexpected'}) :
    JSON.stringify({skill:mockMode==='defer' ? null : 0});
  if (!response.destroyed) {
    response.writeHead(200, {'Content-Type':'application/json'});
    response.end(JSON.stringify({choices:[{message:{content}}]}));
  }
});

let browser;
let stopLocal;
try {
  stopLocal = await launch(base);
  if (!browserOnly) {
    const studentCookie = await join(base, learner);
    const teacherCookie = await join(base, teacher);
    const alternateCookie = await join(base, otherTeacher);
    const local = (path, body) => roomPost(base,path,learner,studentCookie,body);
    const report = () => roomPost(base,'teacher/analytics',teacher,teacherCookie);
    let diagnosis;
    await check('A01','Authorized SQLite diagnosis, rejected unchanged correction, accepted correction, teacher analytics',async () => {
      const first = await local('diagnose',{work});
      assert.equal(first.status,200);
      assert.equal(first.body.index,1);
      assert.equal(first.body.skill,0);
      assert.equal(first.body.uncertain,false);
      diagnosis = first.body;
      const rejected = await local('verify-step',{work,id:diagnosis.id,fix:work[0]});
      assert.equal(rejected.body.valid,false);
      assert.equal((await local('verify-step',{work,id:diagnosis.id,fix})).body.valid,true);
      const current = await report();
      assert.equal(current.body.total,1);
      assert.equal(current.body.rate,100);
      return {diagnosis:first.body, reports:{total:current.body.total,rate:current.body.rate,rank:current.body.rank}};
    });
    await check('A02','Eight concurrent distinct ordinary diagnoses all persist',async () => {
      const responses = await Promise.all(Array.from({length:8},(_,i) =>
        local('diagnose',{work:[`8(x+${30+i})=${400+i}`,`8x+${30+i}=${400+i}`]})));
      assert.deepEqual(responses.map((r) => r.status),Array(8).fill(200));
      assert.equal(new Set(responses.map((r) => r.body.id)).size,8);
      assert.equal((await report()).body.total,9);
      return responses.map(({status,ms}) => ({status,ms}));
    });
    await check('A03','Simultaneous unchanged worksheet reuses its event',async () => {
      const retries = await Promise.all([local('diagnose',{work}),local('diagnose',{work})]);
      assert.deepEqual(retries.map((r) => r.status),[200,200]);
      assert.deepEqual(retries.map((r) => r.body.id),[diagnosis.id,diagnosis.id]);
      assert.equal((await report()).body.total,9);
      return {total:9,retryCount:2};
    });
    await check('A04','Teacher room and read permissions',async () => {
      const rows = await Promise.all([
        post(base,'teacher/analytics',{},teacher.room),
        local('teacher/analytics',{}),
        roomPost(base,'teacher/analytics',teacher,alternateCookie),
        roomPost(base,'teacher/analytics',otherTeacher,alternateCookie),
      ]);
      assert.deepEqual(rows.map((r)=>r.status),[401,403,403,200]);
      assert.equal(rows[3].body.total,0);
      return {anonymous:401,student:403,otherRoomTeacher:403,authorizedEmptyRoom:0};
    });
    await check('A05','Timing baseline for ordinary practice and aggregate reads',async () => {
      const counts = {};
      for (const path of ['practice/generate','teacher/analytics']) {
        const timings = [];
        for (let i=0;i<15;i++) {
          const r = path.startsWith('teacher') ? await report() : await local(path,{skill:2,p:0.2});
          assert.equal(r.status,200);
          timings.push(r.ms);
        }
        timings.sort((a,b)=>a-b);
        counts[path]={n:15,p50:timings[7],p95:timings[14],ms:timings};
      }
      return counts;
    });
    await check('A06','Diagnoses and correction survive isolated process restart',async () => {
      await stopLocal();
      stopLocal = await launch(base);
      const r = await report();
      assert.equal(r.status,200);
      assert.equal(r.body.total,9);
      assert.equal(r.body.rate,11);
      return {total:r.body.total,rate:r.body.rate};
    });
    await check('A07','SQLite diagnosis records exclude raw student work and images',async () => {
      const db = new PrismaClient({datasourceUrl:database});
      try {
        const rows = await db.diagnosis.findMany({where:{classCode:learner.room}});
        assert.equal(rows.length,9);
        const serialized = JSON.stringify(rows);
        assert.equal(serialized.includes(work[0]),false);
        assert.equal(serialized.includes(work[1]),false);
        assert.equal(serialized.includes('data:image'),false);
        return {count:rows.length,columns:Object.keys(rows[0])};
      } finally { await db.$disconnect(); }
    });
    await check('A08','Local quota rejects the thirteenth ordinary request within a minute',async () => {
      const cookie = await join(base,quota);
      const issued = Date.now();
      if (issued%60000>54000) await sleep(60080-issued%60000);
      const responses = [];
      for (let i=0;i<13;i++) responses.push(await roomPost(base,'diagnose',quota,cookie,{work}));
      assert.deepEqual(responses.map(r=>r.status),[...Array(12).fill(200),429]);
      assert.equal(responses.at(-1).retryAfter,'60');
      return {accepted:12,status:429,retryAfter:60};
    });
    mock.listen(new URL(mockBase).port,'127.0.0.1');
    await once(mock,'listening');
    await launch(remoteBase,{AI_API_KEY:'audit-local-placeholder',AI_BASE_URL:mockBase+'/v1',CLASSIFIER_MODEL:'audit-classifier',VISION_MODEL:'audit-vision'});
    await launch(unavailableBase,{SUPABASE_URL:mockBase,SUPABASE_SECRET_KEY:'audit-local-placeholder'});
    const remoteCookie = await join(remoteBase,remoteStudent);
    const remoteTeacherCookie = await join(remoteBase,remoteTeacher);
    const remoteErrorsCookie = await join(remoteBase,remoteErrors);
    const connected = (path,body) => roomPost(remoteBase,path,remoteStudent,remoteCookie,body);
    const teacherRemote = (path) => roomPost(remoteBase,path,remoteTeacher,remoteTeacherCookie);
    let firstModel;
    await check('A09','Remote diagnosis makes one classifier request and returns approved guidance',async () => {
      const before = mockCalls.length;
      firstModel = await connected('diagnose',{work});
      assert.equal(firstModel.status,200);
      assert.equal(firstModel.body.skill,0);
      assert.equal(firstModel.body.uncertain,false);
      assert.equal(firstModel.body.passed,true);
      assert.equal(firstModel.body.hints.length,3);
      assert.deepEqual(mockCalls.slice(before),[{mode:'agree',model:'audit-classifier',vision:false}]);
      return {classifierCalls:1,reviewedHints:firstModel.body.hints};
    });
    await check('A10','Mock vision response survives connected API validation',async () => {
      const scan = await connected('scan',{image:jpeg});
      assert.equal(scan.status,200);
      assert.equal(scan.body.lines[0].confidence,0.79);
      assert.equal(mockCalls.at(-1).model,'audit-vision');
      return scan.body;
    });
    await check('A11','Fresh uncertain diagnosis excluded from misconception rank and warm-up',async () => {
      const uncertain = await connected('diagnose',{work:ambiguous});
      assert.equal(uncertain.status,200);
      assert.equal(uncertain.body.uncertain,true);
      const summary = (await teacherRemote('teacher/analytics')).body;
      const warmup = (await teacherRemote('teacher/warmup')).body;
      assert.equal(summary.unclassified,1);
      assert.equal(summary.total,2);
      assert.deepEqual(summary.rank.map(r=>[r.skill,r.n]),[[0,1]]);
      assert.equal(warmup.items.length,1);
      return {unclassified:summary.unclassified,rank:summary.rank,warmup:warmup.items};
    });
    await check('A12','Latest uncertain verdict agrees with the persisted classification for repeated work',async () => {
      mockMode='defer';
      const repeat = await connected('diagnose',{work});
      const summary = (await teacherRemote('teacher/analytics')).body;
      const warmup = (await teacherRemote('teacher/warmup')).body;
      const observation = {repeatedIdMatches:repeat.body.id===firstModel.body.id,studentUncertain:repeat.body.uncertain,
        rank:summary.rank,unclassified:summary.unclassified,warmupItems:warmup.items.length};
      await writeFile(resolve(out,'repeat-verdict-evidence.json'),JSON.stringify(observation,null,2)+'\n');
      assert.equal(repeat.body.uncertain,true);
      assert.equal(repeat.body.id,firstModel.body.id);
      assert.equal(summary.rank.length,0,JSON.stringify(observation));
      assert.equal(summary.unclassified,2);
      assert.equal(warmup.items.length,0);
      return observation;
    });
    await check('A13','Invalid model response is recoverable 503',async () => {
      mockMode='invalid';
      const r=await roomPost(remoteBase,'diagnose',remoteErrors,remoteErrorsCookie,{work});
      assert.equal(r.status,503);
      return r;
    });
    await check('A14','Unavailable database upstream is recoverable 503',async () => {
      const cookie=await join(unavailableBase,teacher);
      const r=await roomPost(unavailableBase,'teacher/analytics',teacher,cookie);
      assert.equal(r.status,503);
      return r;
    });
    await check('A15','Provider timeout is recoverable 504',async () => {
      mockMode='timeout';
      const r=await roomPost(remoteBase,'diagnose',remoteErrors,remoteErrorsCookie,{work});
      assert.equal(r.status,504);
      assert.ok(r.ms>=10800 && r.ms<22000);
      return r;
    });
    await check('A16','Paid-route quota limits synthetic OCR requests to six per minute',async () => {
      mockMode='agree';
      const cookie=await join(remoteBase,quota);
      const issued=Date.now();
      if (issued%60000>54000) await sleep(60080-issued%60000);
      const statuses=[];
      const before=mockCalls.length;
      for (let i=0;i<7;i++) statuses.push((await roomPost(remoteBase,'scan',quota,cookie,{image:jpeg})).status);
      assert.deepEqual(statuses,[200,200,200,200,200,200,429]);
      assert.equal(mockCalls.length-before,6);
      return {statuses,billableStubCalls:mockCalls.length-before};
    });
  }
  if (!apiOnly) {
    browser = await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
    const context = await browser.newContext({viewport:{width:1400,height:950},acceptDownloads:true,permissions:['clipboard-read','clipboard-write','camera']});
    const p = await context.newPage();
    p.setDefaultTimeout(7500);
    const go = (path='/') => p.goto(base+path,{waitUntil:'domcontentloaded'});
    const btn = (name) => p.getByRole('button',{name,exact:true});
    const click = (name) => btn(name).click();
    const visible = (locator) => locator.waitFor({state:'visible'});
    const room = () => p.locator('button.room');
    const reportReady = () => visible(btn('Export CSV'));
    const currentMastery = () => p.getByRole('progressbar').getAttribute('aria-valuenow');
    const answer = () => p.getByLabel('Your answer',{exact:true});
    const latex = () => p.locator('.equation annotation').first().textContent();
    async function browserJoin(person) {
      await room().click();
      await p.getByLabel('Class code',{exact:true}).fill(person.room);
      await p.getByLabel('Membership credential',{exact:true}).fill(person.credential);
      const [response] = await Promise.all([p.waitForResponse('**/api/classroom/join'),click('Join classroom')]);
      assert.equal(response.status(),200);
      await p.waitForFunction((code)=>document.querySelector('button.room')?.textContent.includes(code),person.room);
    }
    async function leave() {
      await room().click();
      await click('Leave classroom');
      await visible(btn('Demo class'));
    }
    async function typeWork(lines) {
      await click('Type steps');
      for (const [i,line] of lines.entries()) {
        if (i>=2) await p.getByLabel('Step '+i,{exact:true}).press('Enter');
        await p.getByLabel('Step '+(i+1),{exact:true}).fill(line);
      }
    }
    async function drawStroke() {
      const canvas=p.getByLabel('Write math here',{exact:true});
      const box=await canvas.boundingBox();
      await p.mouse.move(box.x+50,box.y+45);
      await p.mouse.down();
      await p.mouse.move(box.x+100,box.y+95,{steps:5});
      await p.mouse.up();
    }
    const screenshot = (name) => p.screenshot({path:resolve(out,'screenshots',name),fullPage:true});
    await check('B01','Desktop notebook, hints, valid fix, then recheck a later error',async () => {
      await go();
      await typeWork(['13(y+5)=143','13y+5=143','y=23']);
      await click('Check steps');
      await visible(p.getByText(/Step 2 ·/));
      for (let i=1;i<=3;i++) await click('Hint '+i+' of 3');
      await visible(p.getByText(/Focus ·/));
      await p.getByLabel('Fix Step 2',{exact:true}).fill('13y+65=143');
      await click('Check fix');
      await visible(p.getByText('Later steps still need checking.',{exact:false}));
      await click('Continue with my correction');
      await click('Check steps');
      await visible(p.getByLabel('Fix Step 3',{exact:true}));
    },p);
    await check('B02','Synthetic upload, rotation, manual transcription, and canvas export',async () => {
      await go();
      const pixels=await p.evaluate(() => {
        const canvas=document.createElement('canvas'); canvas.width=160; canvas.height=90;
        const c=canvas.getContext('2d'); c.fillStyle='white';c.fillRect(0,0,160,90);
        c.fillStyle='black';c.font='24px serif';c.fillText('7 + 25 = 32',8,42);
        return canvas.toDataURL('image/png').split(',')[1];
      });
      const fixture=Buffer.from(pixels,'base64');
      await writeFile(resolve(out,'synthetic-upload.png'),fixture);
      const [chooser] = await Promise.all([p.waitForEvent('filechooser'),click('Upload image')]);
      await chooser.setFiles({name:'synthetic-work.png',mimeType:'image/png',buffer:fixture});
      const image=p.getByAltText('Submitted math',{exact:true});
      await visible(image);
      const original=await image.getAttribute('src');
      await click('Rotate');
      await p.waitForFunction((src)=>document.querySelector('img[alt="Submitted math"]')?.getAttribute('src')!==src,original);
      await visible(p.getByText('Demo mode · Type your work below.',{exact:true}));
      await p.getByLabel('Step 1',{exact:true}).fill('7+25');
      await p.getByLabel('Step 2',{exact:true}).fill('32');
      await click('Check steps');
      await visible(p.getByText(/No error detected/));
      await go();
      await click('Draw / Whiteboard');
      await drawStroke();
      await click('Undo');
      assert.equal(await btn('Scan work').isDisabled(),true);
      await click('Eraser');
      assert.equal(await btn('Eraser').getAttribute('aria-pressed'),'true');
      await click('Pen');
      await drawStroke();
      await click('Clear');
      assert.equal(await btn('Scan work').isDisabled(),true);
      await drawStroke();
      await click('Scan work');
      await visible(image);
    },p);
    await check('B03','Fake camera stream stops when capture is cancelled',async () => {
      await p.addInitScript(() => {
        const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        navigator.mediaDevices.getUserMedia=async (...args) => {
          window.rcAuditStream=await get(...args);
          return window.rcAuditStream;
        };
      });
      await go();
      await click('Use camera');
      await visible(p.locator('video'));
      assert.equal(await p.evaluate(()=>window.rcAuditStream.getVideoTracks()[0].readyState),'live');
      await click('Cancel');
      await p.waitForFunction(()=>window.rcAuditStream.getVideoTracks()[0].readyState==='ended');
    },p);
    await check('B04','HTTP 400 stays editable; HTTP 503, broken transport and malformed success recover via Retry',async () => {
      await go();
      await typeWork(work);
      let phase=0;
      const inject = async (route) => {
        phase++;
        if (phase===1) return route.fulfill({status:400,json:{error:'Audit client input message'}});
        if (phase===2) return route.fulfill({status:503,json:{error:'Audit recoverable service message'}});
        if (phase===3) return route.abort('failed');
        if (phase===4) return route.fulfill({status:200,json:{unexpected:true}});
        return route.continue();
      };
      await p.route('**/api/diagnose',inject);
      try {
        await click('Check steps');
        await visible(p.getByText('Audit client input message',{exact:true}));
        assert.equal(await btn('Retry').count(),0);
        await click('Check steps');
        await visible(p.getByRole('status').filter({hasText:'Audit recoverable service message'}));
        await click('Retry');
        await visible(p.getByText(/couldn.t reach the server/i));
        await click('Retry');
        await visible(btn('Retry'));
        await click('Retry');
        await visible(p.getByLabel('Fix Step 2',{exact:true}));
        assert.equal(phase,5);
      } finally { await p.unroute('**/api/diagnose',inject); }
    },p);
    await check('B05','Tablet practice filters, six editor controls, invalid answer and reload',async () => {
      await p.setViewportSize({width:820,height:1040});
      await go('/practice');
      await visible(answer());
      const filters=p.locator('.topicbar select');
      assert.deepEqual(await Promise.all([filters.first().locator('option').count(),filters.last().locator('option').count()]),[15,48]);
      await filters.first().selectOption({index:2});
      assert.ok(await filters.last().locator('option').count()<48);
      await filters.first().selectOption({index:0});
      for (const name of ['Fraction','Square','Power','Square root','Pi','Parentheses']) {
        await answer().fill('');
        await click(name);
        assert.ok((await answer().inputValue()).length>0,name);
      }
      await answer().fill('1/0');
      await click('Check');
      await visible(p.getByText(/Enter one number or calculation/));
      assert.equal(await btn('Retry').count(),0);
      await answer().fill('12345');
      await p.getByRole('button',{name:/^Scratchpad /}).click();
      await p.getByLabel('Step 1',{exact:true}).fill('24+13');
      const prompt=await latex();
      await p.reload();
      await visible(answer());
      assert.equal(await answer().inputValue(),'12345');
      assert.equal(await p.getByLabel('Step 1',{exact:true}).inputValue(),'24+13');
      assert.equal(await latex(),prompt);
    },p);
    await check('B06','Class switch preserves draft and mastery and isolates same-class users',async () => {
      await p.setViewportSize({width:1400,height:950});
      await go('/practice?skill=0');
      await browserJoin(browserLearner);
      await visible(answer());
      assert.equal(await currentMastery(),'20');
      const extract=(await latex()).match(/^(\d+)\(x\+(\d+)\)/);
      assert.ok(extract);
      await answer().fill(String(Number(extract[1])*Number(extract[2])));
      let submissions=0;
      const count=(req)=>{if(req.url().endsWith('/api/practice/submit')) submissions++;};
      p.on('request',count);
      await p.evaluate(() => {
        const form=document.querySelector('input[aria-label="Your answer"]').form;
        form.requestSubmit(); form.requestSubmit();
      });
      await visible(p.getByText(/Nice reasoning/));
      p.off('request',count);
      assert.equal(submissions,1);
      const mastered=await currentMastery();
      assert.ok(Number(mastered)>20);
      await click('Next problem');
      await visible(answer());
      await answer().fill('773');
      await leave();
      await browserJoin(secondSameRoom);
      await visible(answer());
      assert.equal(await currentMastery(),'20');
      assert.equal(await answer().inputValue(),'');
      await browserJoin(other);
      await visible(answer());
      assert.equal(await currentMastery(),'20');
      assert.equal(await answer().inputValue(),'');
      await browserJoin(browserLearner);
      await visible(answer());
      assert.equal(await currentMastery(),mastered);
      assert.equal(await answer().inputValue(),'773');
    },p);
    await check('B07','Uncertain diagnosis does not steer the student into an unrelated skill',async () => {
      await go();
      await typeWork(ambiguous);
      await click('Check steps');
      await visible(p.getByText(/Cause uncertain/));
      await p.getByText('Help narrow down the cause',{exact:true}).click();
      await visible(p.getByText(/Which operation did you intend/));
      await screenshot('uncertain-diagnosis.png');
      await p.getByLabel('Fix Step 2',{exact:true}).fill('23x+253=187');
      await click('Check fix');
      const link=p.getByRole('link',{name:/Nice fix/});
      await visible(link);
      const href=await link.getAttribute('href');
      await link.click();
      await visible(p.getByText(/The cause of the error was uncertain/));
      const activeSkill=await p.locator('.topicbar select').last().inputValue();
      await screenshot('uncertain-practice-chooser.png');
      const generatedTask=await answer().count();
      await writeFile(resolve(out,'uncertain-practice-evidence.json'),JSON.stringify({href,activeSkill,generatedTask},null,2)+'\n');
      assert.equal(href,'/practice?choose=1');
      assert.equal(activeSkill,'');
      assert.equal(generatedTask,0);
    },p);
    await check('B08','Private teacher report and CSV reflect distinct uncertain and confirmed events',async () => {
      const currentStudent = await join(base,learner);
      const confirmed = await roomPost(base,'diagnose',learner,currentStudent,{work});
      assert.equal(confirmed.status,200);
      const uncertain = await roomPost(base,'diagnose',learner,currentStudent,{work:ambiguous});
      assert.equal(uncertain.body.uncertain,true);
      await go('/teacher');
      await visible(p.getByText(/do not have permission/));
      assert.equal(await btn('Export CSV').count(),0);
      await browserJoin(teacher);
      await reportReady();
      await visible(p.getByText(/Unclassified diagnoses/));
      const [csv]=await Promise.all([p.waitForEvent('download'),click('Export CSV')]);
      const contents=await readFile(await csv.path(),'utf8');
      assert.equal(csv.suggestedFilename(),teacher.room+'-last-7-days.csv');
      assert.match(contents,/"Unclassified",\d+,\d+/);
      assert.match(contents,/"Incomplete distribution",\d+,\d+/i);
      await writeFile(resolve(out,'class-export-synthetic.csv'),contents);
      await click('Generate warm-up');
      await visible(p.locator('.warmup article').first());
      assert.ok(await p.locator('.warmup article').count()>0);
      await click('Copy');
      await visible(p.locator('.warmup').getByRole('status'));
      await p.evaluate(()=>{window.print=()=>{window.rcPrintCalled=true;};});
      await click('Print');
      assert.ok(await p.evaluate(()=>window.rcPrintCalled));
      await click('Launch Projector View');
      await visible(btn('Exit projector'));
      await click('Exit projector');
      await browserJoin(otherTeacher);
      await reportReady();
      assert.equal(await p.getByText(/Unclassified diagnoses/).count(),0);
      await screenshot('teacher-empty-isolated.png');
      return {filename:csv.suggestedFilename(),customUnclassified:true,emptyRoom:otherTeacher.room};
    },p);
    await check('B09','Mobile Spanish, high contrast, large text, skip link and responsive navigation',async () => {
      await p.setViewportSize({width:390,height:844});
      await go();
      await p.keyboard.press('Tab');
      const keyboardTarget=await p.evaluate(()=>document.activeElement?.getAttribute('href'));
      assert.equal(keyboardTarget,'#content');
      await click('Español');
      await click('Alto contraste');
      await click('Texto grande');
      const widths=[];
      for (const path of ['/','/practice','/teacher','/impact','/compare','/review']) {
        await go(path);
        await p.waitForFunction(()=>document.documentElement.lang==='es' &&
          document.documentElement.classList.contains('contrast') &&
          document.documentElement.classList.contains('largeText'));
        const {scroll,view}=await p.evaluate(()=>({scroll:document.documentElement.scrollWidth,view:innerWidth}));
        widths.push({path,scroll,view});
      }
      await writeFile(resolve(out,'responsive-widths.json'),JSON.stringify(widths,null,2)+'\n');
      assert.deepEqual(widths.filter(({scroll,view})=>scroll>view+1),[]);
      await click('English');
    },p);
    await check('B10','Reasoning Lab, Blind Review and Impact development evidence',async () => {
      await p.setViewportSize({width:1024,height:900});
      await go('/compare');
      await click('See the steps');
      await p.locator('button.pathLine').first().click();
      await p.locator('button.pathLine').last().click();
      await click('Reveal diagnoses');
      assert.equal(await p.locator('.pathFeedback').count(),2);
      await go('/review');
      assert.equal(await p.locator('.blindReveal').isDisabled(),true);
      await p.locator('.blindWork button').nth(1).click();
      await p.locator('select').first().selectOption({index:1});
      await p.locator('.blindReveal').click();
      await visible(p.getByText('Reference',{exact:true}));
      await go('/impact#evidence');
      await visible(p.locator('.scores'));
      await click('Run tests again');
      await visible(p.getByText(/Run 2 ·/));
      await p.locator('#evidence summary').click();
      assert.equal(await p.locator('#evidence tbody tr').count(),30);
    },p);
    await check('B11','Judge walkthrough and synthetic class warm-up complete in-browser',async () => {
      await go('/?judge=1');
      await click('Check sample');
      await p.locator('.explain summary').click();
      await visible(p.getByText(/100% reference match · prepared sample/).first());
      await p.getByLabel('Fix Step 2',{exact:true}).fill('2x+6=14');
      await click('Check fix');
      await p.locator('.tourActions a').click();
      await visible(answer());
      const values=(await latex()).match(/^(\d+)\(x\+(\d+)\)/);
      assert.ok(values);
      await answer().fill(String(Number(values[1])*Number(values[2])));
      await click('Check');
      await visible(p.locator('.mastery .delta'));
      await p.locator('.tourActions').getByRole('link',{name:'Class report'}).click();
      await visible(p.getByText(/Your walkthrough added/));
      await click('Create activity');
      await visible(p.locator('.warmup article').first());
      assert.equal(await p.locator('.warmup article').count(),2);
      await screenshot('judge-class-warmup.png');
    },p);
    await check('B12','Practice remains usable when browser storage is denied',async () => {
      const inhibited=await browser.newContext();
      try {
        await inhibited.addInitScript(() => {
          for (const method of ['getItem','setItem','removeItem']) {
            Storage.prototype[method]=() => {throw new DOMException('audit denied','SecurityError');};
          }
        });
        const tab=await inhibited.newPage();
        await tab.goto(base+'/practice?skill=0');
        await tab.getByLabel('Your answer').fill('999');
        await tab.getByRole('button',{name:'Check',exact:true}).click();
        await tab.locator('.delta').waitFor();
      } finally { await inhibited.close(); }
    },p);
    await check('B13','A draft survives reloading a practice deep link after changing skill',async () => {
      await p.setViewportSize({width:820,height:1040});
      await go('/practice?skill=0');
      await visible(answer());
      await p.locator('.topicbar select').last().selectOption('2');
      await visible(p.locator('.mastery h2').filter({hasText:'Negative Sign Flip'}));
      await answer().fill('77123');
      await screenshot('deep-link-draft-before.png');
      const before={url:new URL(p.url()).pathname+new URL(p.url()).search,skill:await p.locator('.mastery h2').textContent(),draft:await answer().inputValue(),prompt:await latex()};
      await p.reload();
      await visible(answer());
      const after={url:new URL(p.url()).pathname+new URL(p.url()).search,skill:await p.locator('.mastery h2').textContent(),draft:await answer().inputValue(),prompt:await latex()};
      await screenshot('deep-link-draft-after.png');
      await writeFile(resolve(out,'deep-link-draft-evidence.json'),JSON.stringify({before,after},null,2)+'\n');
      assert.equal(after.draft,before.draft,JSON.stringify({before,after}));
      assert.equal(after.skill,before.skill);
    },p);
    await check('B14','Bundled competition video loads and can seek in Chromium',async () => {
      const response=await p.request.get(base+'/walkthrough.mp4',{headers:{Range:'bytes=0-4095'}});
      assert.equal(response.status(),206);
      assert.match(response.headers()['content-type'],/^video\/mp4/);
      await p.goto(base+'/walkthrough.mp4');
      await p.waitForFunction(()=>Number.isFinite(document.querySelector('video')?.duration));
      const video=p.locator('video');
      const duration=await video.evaluate((node)=>{node.pause();node.currentTime=35;return node.duration;});
      assert.ok(duration>=120 && duration<=150,duration);
      await p.waitForFunction(()=>!document.querySelector('video').seeking && document.querySelector('video').currentTime>=34);
      await screenshot('competition-video-35s.png');
      return {durationSeconds:duration,seekSeconds:35};
    },p);
    await check('B15','Browser displays mocked connected transcription and honors student edits',async () => {
      const sessionRoute = async (route) => {
        const response=await route.fetch();
        const session=await response.json();
        await route.fulfill({response,json:{...session,connected:true}});
      };
      const scanRoute = async (route) => {
        const body=route.request().postDataJSON();
        assert.match(body.image,/^data:image\/jpeg;base64,/);
        await route.fulfill({status:200,json:{lines:[
          {latex:'7+25',box:[0.1,0.12,0.5,0.2],confidence:0.93},
          {latex:'33',box:[0.1,0.45,0.3,0.2],confidence:0.56},
        ]}});
      };
      await p.route('**/api/classroom/session',sessionRoute);
      await p.route('**/api/scan',scanRoute);
      try {
        await p.setViewportSize({width:390,height:844});
        await go();
        const [chooser]=await Promise.all([p.waitForEvent('filechooser'),click('Upload image')]);
        await chooser.setFiles(resolve(out,'synthetic-upload.png'));
        const second=p.getByLabel('Step 2',{exact:true});
        await p.waitForFunction(()=>document.querySelector('input[aria-label="Step 2"]')?.value==='33');
        await visible(p.getByAltText('Submitted math',{exact:true}));
        await second.fill('32');
        await click('Check steps');
        await visible(p.getByText(/No error detected/));
        return {mockTranscription:'7+25; 33',studentCorrection:'32'};
      } finally {
        await p.unroute('**/api/classroom/session',sessionRoute);
        await p.unroute('**/api/scan',scanRoute);
      }
    },p);
  }
} finally {
  if (browser) await browser.close();
  if (mock.listening) {
    mock.closeAllConnections();
    await new Promise((resolve)=>mock.close(resolve));
  }
  for (const stop of [...active]) await stop();
}
console.log(JSON.stringify({suite,passed:results.filter(r=>r.status==='pass').length,failed:results.filter(r=>r.status==='fail').length}));
if (results.some((result) => result.status === 'fail')) process.exitCode = 1;
