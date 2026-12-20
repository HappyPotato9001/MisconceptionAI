import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

// Node 24's type stripping can run the checker directly without npm.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      try { return nextResolve(specifier, context); }
      catch (error) {
        if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
        return nextResolve(specifier + ".ts", context);
      }
    }
    return nextResolve(specifier, context);
  },
});

const { stepReader } = await import("../../lib/steps.ts");
const { clean } = await import("../../lib/math.ts");
const { classify } = await import("../../lib/classifier.ts");
const { skills, samples } = await import("../../lib/taxonomy.ts");
let provider;
try {
  const { DemoProvider } = await import("../../lib/provider.ts");
  provider = new DemoProvider();
} catch (error) {
  if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
}
async function inspect(work) {
  if (provider) {
    try { return await provider.inspect(work); }
    catch (error) {
      const unsupported = /^Demo supports.*line (\d+)/.exec(error.message);
      if (!unsupported) throw error;
      return { unsupported: Number(unsupported[1]) - 1 };
    }
  }
  const read = stepReader();
  for (const [index, line] of work.entries()) {
    let step;
    try { step = read(line); }
    catch { return { unsupported: index }; }
    if (!step.valid) return { index, ...classify(step.before, step.current) };
  }
  return { index: -1 };
}

const cases = [];
const add = (family, expected, ...work) =>
  cases.push({ id: "M" + String(cases.length + 1).padStart(3, "0"), family, expected, work });
for (let i = 11; i <= 24; i++) {
  const b = i + 3;
  add("arithmetic", -1, `(${i}+6)*3-2`, `${i + 6}×3-2`, String((i + 6) * 3 - 2));
  add("arithmetic", 1, `${i}+6*3`, String((i + 6) * 3));
  add("fractions", -1, `1/${i}+2/${b}`, `\\frac{${b + 2*i}}{${i*b}}`);
  add("fractions", 1, `2/${i}-1/${b}`, `1/${b - i}`);
  add("negatives", -1, `-${i}−(−${b})`, `-${i}+${b}`, "=3");
  add("negatives", 2, `-${i}-(-${b})`, `-${i}+${b}`, "-3");
  add("distribution", -1, `-${i}(t-${b})`, `${i*b}-${i}t`);
  add("distribution", 1, `-${i}(u-${b})`, `-${i}u-${i*b}`);
  add("linear alternative method", -1, `${i}(q+4)=${i*b}`, `${b}=q+4`, `${b - 4}=q`);
  add("linear", 2, `${i}x+5=${i*b + 5}`, `${i}x=${i*b}`, `x=${b + 1}`);
  add("multiple mistakes", 1, `${i}(x+3)=${i*b}`, `${i}x+3=${i*b}`, `x=${b + 1}`);
  add("numeric equality", 0, `${i}+${b}=${i + b + 2}`, String(i + b));
  add("radicals and powers", -1, `√(${i*i})+2^3`, String(i + 8));
  add("radicals and powers", 1, `(-${i})^2`, String(-i*i));
  add("equivalent linear notation", -1, `x/2+x=${3*i}`, `3x=${6*i}`, `x=${2*i}`);
  add("invalid denominator", "unsupported", `${i}/0`);
  add("invalid denominator", "unsupported", `${i}/(1/0)`, "0");
  add("decimals", -1, `.${i}+0.5`, `=${(i + 50)/100}`);
}
for (const [expected, family, ...work] of [
  ["unsupported","nonlinear","x^2+1","2x+1"],
  ["unsupported","nonlinear","x^3-x","0"],
  ["unsupported","nonlinear","x*(x-1)*(x-2)*(x+3)+x","x"],
  ["unsupported","nonlinear","x*(x-1)*(x-2)*(x+3)+x=3","x=3"],
  ["unsupported","nonlinear","3+x*(x-1)*(x-2)*(x+3)","3"],
  ["unsupported","unsupported notation","x+y=2"],
  ["unsupported","unsupported notation","x<2"],
  ["unsupported","unsupported notation","x=2 or x=3"],
  ["unsupported","unsupported notation","x=|3|"],
  ["unsupported","domain","x/x","1"],
  ["unsupported","domain","√(-9)"],
  ["unsupported","malformed",""],
  ["unsupported","malformed","3 4"],
  ["unsupported","malformed","(3+4"],
  ["unsupported","malformed","3==3"],
  ["unsupported","malformed","4+*2"],
  ["unsupported","malformed","2x="],
  [1,"integer precision","9007199254740992","9007199254740993"],
  [1,"tolerance","0","0.000000001"],
  [-1,"format","1/2+1/4","= .75","=3/4"],
  [-1,"format","1÷4","\\dfrac{1}{4}","0.25"],
  [-1,"format","3t−9=0","9=3t","t=3"],
  [-1,"exponent precedence","-2^2","-4"],
  [-1,"exponent precedence","2^3^2","512"],
  [-1,"same endpoint different reasoning","11+5*4","11+20","31"],
  [1,"same endpoint different reasoning","11+5*4","16*4","31"],
  [2,"same endpoint different reasoning","11+5*4","11+20","64"],
  [1,"same endpoint different reasoning","11+5*4","16*4","64"],
]) add(family, expected, ...work);
assert.equal(new Set(cases.map(r => JSON.stringify(r.work))).size, cases.length);

const start = performance.now();
const math = [];
for (const { expected, ...row } of cases) {
  const result = await inspect(row.work);
  const actual = result.unsupported !== undefined ? "unsupported" : result.index;
  math.push({ ...row, expected, actual, pass: actual === expected, ...result });
}
const mathMs = performance.now() - start;

const deck = [];
const item = (expected, family, before, after) =>
  deck.push({ id: "C" + String(deck.length + 1).padStart(3, "0"), expected, family, before, after });
for (let a = 13; a < 25; a++) {
  const b = a+3, c = a+7;
  item(0, "constant left of variable", `-${a}(${b}-x)=${c}`, `-${a*b}-x=${c}`);
  item(1, "different numerators and denominators", `4/${a}+7/${b}`, `11/${a+b}`);
  item(2, "negative subtrahend inside parentheses", `${c}+(${b}-(-${a}))`, `${c}+(${b}-${a})`);
  item(3, "division before subtraction", `${c}-${b*2}/2`, `(${c}-${b*2})/2`);
  item(4, "operation applied on right only", `${c}=2x-${a}`, `${c}+${a}=2x-${a}`);
  item(16, "incorrect product of two-digit numbers", `${a}*${b}`, String(a*b+10));
}
for (const [label,before,after] of [
  [5,"6x+9","15x"], [5,"9+3x","12x"],
  [6,"x^5*x^6","x^30"], [6,"3^4*3^3","3^12"],
  [7,"12/(3/8)","12*(3/8)"], [7,"15/(2/7)","15*(2/7)"],
  [8,"4.58+0.7","4.65"], [8,"6.042+0.63","6.105"],
  [9,"15% of 60","15*60"], [9,"22% of 35","22*35"],
  [10,"(x+7)^2","x^2+49"], [10,"(x-8)^2","x^2+64"],
  [11,"3/7*2/9","6/16"], [11,"4/11*5/8","20/19"],
  [12,"|-11|+6","-11+6"], [12,"|-13|-7","-13-7"],
  [13,"mean(2,7,12)","(2+7+12)/2"], [13,"mean(6,9,15)","(6+9+15)/2"],
  [14,"2:7=10:x","x=15"], [14,"3:8=15:x","x=20"],
  [15,"area of a 13 by 9 rectangle","2*(13+9)"], [15,"area of a 14 by 8 rectangle","2*(14+8)"],
]) item(label, "taxonomy label absent from local training", before, after);
for (const [before, after] of [
  ["31-(-5)","26"], ["3(2x-5)","6x-5"], ["11+7*3","54"],
  ["4x+11=40","4x=40"], ["4.05+0.6","4.11"], ["2/9+5/7","7/16"],
  ["9*13","107"], ["(x+9)^2","x^2+81"],
]) item("ambiguous", "one transition cannot establish learner intent", before, after);

const normalized = (s) => clean(s).replace(/\(\((\d+)\)\/\((\d+)\)\)/g, "$1/$2");
const key = (a,b) => JSON.stringify([normalized(a),normalized(b)]);
const existing = new Set();
function addExcluded(work) {
  for (let i = 1; i < work.length; i++) existing.add(key(work[i-1],work[i]));
}
samples.forEach(sample => addExcluded(sample.slice(2)));
for (let i = 2; i <= 9; i++) {
  const b=i+1, r=3*i+7;
  for (const pair of [
    [`${i}(x+${b})=${r}`,`${i}x+${b}=${r}`],[`${i}(x-${b})`,`${i}x-${b}`],[`${i}(${b}+x)`,`${i*b}+x`],
    [`1/${i}+1/${b}`,`2/${i+b}`],[`2/${b}+3/${r}`,`5/${b+r}`],
    [`${b}-(-${i})`,`${b}-${i}`],[`${r}-(-${b})+${i}`,`${r}-${b}+${i}`],[`-(-${i})`,`-${i}`],
    [`${i}+${b}*3`,`(${i+b})*3`],[`${i}+${b}*2`,String((i+b)*2)],[`${r}-${i}*2`,`${r-i}*2`],
    [`x+${i}=${r}`,`x=${r}`],[`${i}x-${b}=${r}`,`${i}x=${r}`],[`${i}x=${r}`,`x=${r}`],
    [`${i}+${b}`,String(i+b+1)],[`${r}-${i}`,String(r-i-1)],[`${i}*${b}`,String(i*b+2)],
  ]) addExcluded(pair);
}
for (let i = 0; i < 8; i++) {
  const a=4+i%4, b=5+i%3, n=8+i, c=2+i%3;
  for (const work of [
    [`${a}(x+${b})=${a*n}`,`${a}x=${a*n}`,`x=${n}`],
    [`${a}(x+${b})=${a*n}`,`x+${b}=${n}`,`x=${n}`],
    [`${n}-(-${c})+3`,`${n}-${c}+3`,String(n-c+3)],
    [`${n}-(-${c})+3`,`${n+c}+3`,String(n-c+3)],
    [`${a}+3*${c}`,`${a+3}*${c}`,String((a+3)*c)],
    [`${a}+3*${c}`,`${a}+${3*c}`,String((a+3)*c)],
  ]) addExcluded(work);
}
const developmentSource = (await import("node:fs")).readFileSync(
  new URL("../../lib/evaluation.ts", import.meta.url), "utf8"
);
const development = [...developmentSource.matchAll(/^  \[-?\d+, -?\d+, (\[.*\])\],$/gm)];
assert.equal(development.length,30);
development.forEach(([,work]) => addExcluded(JSON.parse(work)));
assert.equal(new Set(deck.map(r => key(r.before,r.after))).size, deck.length);
for (const r of deck) assert(!existing.has(key(r.before,r.after)), `Overlap: ${r.id}`);

const classifier = [];
for (const row of deck) {
  const answer = classify(row.before,row.after);
  const prediction = answer.match.uncertain ? "defer" : answer.skill;
  const pipeline = await inspect([row.before,row.after]);
  classifier.push({ ...row, prediction, match: answer.match, pipeline });
}
const labels = skills.map(([label], index) => ({ index, label }));
function metrics(rows) {
  const predictedLabels = [...new Set(rows.map(r => r.expected))].sort((a,b) => a-b);
  const matrix = {};
  for (const label of predictedLabels) matrix[label] = Object.fromEntries(
    [...labels.map(r=>r.index),"defer"].map(l=>[l,0])
  );
  for (const r of rows) matrix[r.expected][r.prediction]++;
  const perClass = predictedLabels.map(label => {
    const support=rows.filter(r=>r.expected===label).length;
    const predicted=rows.filter(r=>r.prediction===label).length;
    const tp=matrix[label][label];
    return { label, support, predicted, tp, precision: predicted ? tp/predicted : 0,
      recall: tp/support, f1: 2*tp/(support+predicted) };
  });
  const correct=rows.filter(r=>r.expected===r.prediction).length;
  const deferred=rows.filter(r=>r.prediction==="defer").length;
  const macro=Object.fromEntries(["precision","recall","f1"].map(measure=>[
    measure, perClass.reduce((sum,row)=>sum+row[measure],0)/perClass.length
  ]));
  return { count:rows.length,correct,deferred,accuracy:correct/rows.length,
    deferral:deferred/rows.length,answeredAccuracy:correct/(rows.length-deferred),
    macro,perClass,matrix };
}
const errors=math.filter(r=>Number.isInteger(r.expected)&&r.expected>=0);
const valid=math.filter(r=>r.expected===-1);
const unsupported=math.filter(r=>r.expected==="unsupported");
const families=Object.fromEntries([...new Set(math.map(r=>r.family))].map(family=>{
  const rows=math.filter(r=>r.family===family);
  return [family,{total:rows.length,passed:rows.filter(r=>r.pass).length}];
}));
const summary={
  runner: provider ? "DemoProvider.inspect" : "stepReader and classify replay",
  math: {
    count:math.length,passed:math.filter(r=>r.pass).length,mathMs,families,
    valid:valid.length,falsePositive:valid.filter(r=>Number.isInteger(r.actual)&&r.actual>=0).length,
    validRejected:valid.filter(r=>r.actual==="unsupported").length,
    errors:errors.length,falseNegative:errors.filter(r=>r.actual===-1).length,
    errorRejected:errors.filter(r=>r.actual==="unsupported").length,
    firstErrorCorrect:errors.filter(r=>r.pass).length,
    unsupported:unsupported.length,unsupportedRejected:unsupported.filter(r=>r.pass).length,
    unsupportedAccepted:unsupported.filter(r=>r.actual===-1).length,
  },
  classifier: {
    all:metrics(classifier.filter(r=>r.expected!=="ambiguous")),
    trainedLabels:metrics(classifier.filter(r=>[0,1,2,3,4,16].includes(r.expected))),
    ambiguous:classifier.filter(r=>r.expected==="ambiguous"),
    pipelineBadTransition:classifier.filter(r=>r.pipeline.index===1).length,
    pipelineRejected:classifier.filter(r=>r.pipeline.unsupported!==undefined).length,
  },
  labels,
};
const save = (name,data) => writeFileSync(new URL(name,import.meta.url), JSON.stringify(data,null,2)+"\n");
// A second, structurally varied bank. Keep the original stress bank intact.
const mixed = [
  [0,"8(x+12)=104","8x+12=104"],
  [0,"3(4x-9)","12x-9"],
  [0,"7(14+x)","98+x"],
  [0,"(x-11)*5","5x-11"],
  [0,"-2(x+13)","-2x+13"],
  [0,"12+6(x+11)","12+6x+11"],
  [1,"1/15+1/21","2/36"],
  [1,"5/12+2/9","7/21"],
  [1,"4/7+1/7","5/14"],
  [1,"7/13+6/19+0","13/32+0"],
  [1,"(2/11)+(5/14)","7/25"],
  [1,"3/8+4/9+5/12","12/29"],
  [2,"18-(-12)","18-12"],
  [2,"-(-34)","-34"],
  [2,"-31-(-7)","-31-7"],
  [2,"14-(-10)+5","14-10+5"],
  [2,"6+21-(-8)","6+21-8"],
  [2,"19-(-4)-3","19-4-3"],
  [3,"21+6*5","135"],
  [3,"18-7*2","11*2"],
  [3,"42+12/6","54/6"],
  [3,"4+11*8","15*8"],
  [3,"30-3^2","27^2"],
  [3,"8+15÷3+1","23÷3+1"],
  [4,"x+31=57","x=57"],
  [4,"12x=84","x=84"],
  [4,"9x-14=22","9x=22"],
  [4,"51=x+13","51=x"],
  [4,"8x+7=55","8x=55"],
  [4,"11-x=5","-x=5"],
  [16,"41+29","71"],
  [16,"37-18","20"],
  [16,"9*12","109"],
  [16,"95/5","18"],
  [16,"(-6)+23","16"],
  [16,"12.5+0.5","14"],
];
const varied=[];
for(const [expected,before,after] of mixed){
  const id=key(before,after);
  assert.ok(!existing.has(id) && !deck.some(r=>key(r.before,r.after)===id));
  existing.add(id);
  const pipeline=await inspect([before,after]);
  assert.equal(pipeline.index,1, id);
  const {skill,match}=classify(before,after);
  varied.push({expected,before,after,prediction:match.uncertain?"defer":skill,match});
}
const diverse=metrics(varied);
save("varied-classifier.json",{...diverse,rows:varied});
console.log("Varied bank",JSON.stringify(diverse));
save("evaluation-summary.json",summary);
save("math-cases.json",math);
save("classifier-cases.json",classifier);
console.log(JSON.stringify({runner:summary.runner, math:summary.math,
  classifier:Object.fromEntries(["all","trainedLabels"].map(k=>[k,
    Object.fromEntries(Object.entries(summary.classifier[k]).filter(([field])=>!["matrix","perClass"].includes(field)))]))
},null,2));
