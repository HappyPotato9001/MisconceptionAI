import { DemoProvider } from "../lib/provider";
import { previewMath,numeric } from "../lib/expression";

const tutor = new DemoProvider();
const checks: { category:string; input:string[]; expected:number|string }[] = [];
for (const n of [17,23,31,48,67,83]) {
  checks.push(
    { category:"signed arithmetic",input:[n+"-(-12)+5",(n+12)+"+5",String(n+17)],expected:-1 },
    { category:"exact decimal",input:[n+".125+0.375",n+".5"],expected:-1 },
    { category:"equation with rational coefficient",input:["3w/4+"+n+"="+(n+12),"3w/4=12","w=16"],expected:-1 },
    { category:"wrong operation",input:[n+"+3^2","("+n+"+3)^2"],expected:1 },
    { category:"later fractional mistake",input:[n+"/8+5/8",(n+5)+"/8",(n+4)+"/8"],expected:2 },
    { category:"undefined subexpression",input:["0*("+n+"/(7-7))","0"],expected:"unsupported" },
    { category:"nonlinear equation",input:["(w-"+n+")*(w+"+n+")=0","w="+n],expected:"unsupported" },
    { category:"variable denominator",input:[n+"/(3-v)=1"],expected:"unsupported" },
  );
}
const rows=[];
for (const check of checks) {
  let actual: number|string;
  try { actual=(await tutor.inspect(check.input)).index; }
  catch { actual="unsupported"; }
  rows.push({...check,actual,pass:actual===check.expected});
}
const previewChecks=[
  ["(1.2+3/5)^2",3.24],["-3^(2+1)/9",-3],["√(9/16)*8",6],
  ["12/(2^(-1))",24],["8/-2^2",-2],["1/(1/7+1/5)",35/12],
] as const;
const previews=previewChecks.map(([source,expected]) => {
  const preview=previewMath(source);
  return {source,expected,preview,pass:preview!==null && Math.abs(numeric(source)-expected)<1e-12 &&
    Math.abs(numeric(preview)-expected)<1e-12};
});
console.log(JSON.stringify({math:rows.filter(row=>row.pass).length,total:rows.length,
  previewsPassed:previews.filter(row=>row.pass).length,previews,rows},null,2));
