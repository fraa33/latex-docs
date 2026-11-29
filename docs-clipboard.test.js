import {test} from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';import {docsPayload,DOCS_MIME} from './docs-clipboard.js';
const doc=new JSDOM('').window.document;
const data=s=>JSON.parse(JSON.parse(docsPayload(s,doc).native).data).resolved;
for(const [name,formula,command]of [['indice',String.raw`\[L_1*L_2=\{xy\mid x\in L_1,y\in L_2\}\]`,'\\subscript'],['Bayes',String.raw`\[P(T\mid A)=\frac{P(A\mid T)P(T)}{P(A)}\]`,'\\frac'],['sommatoria',String.raw`\[\sum_{i=1}^{n}P(X_i=x)\]`,'\\sumab'],['limite',String.raw`\[P(T=\infty)=\lim_{n\to\infty}P(T>n)\]`,'\\lima'],['annidamento',String.raw`\[\frac{\sqrt{1+\frac{x_i^2}{y^{n+1}}}}{(1+x)^2}\]`,'\\sqrt']])test('Formato Docs '+name,()=>{const r=data(formula);assert.match(r.dsl_spacers,/\u001a/);const f=r.dsl_styleslices.find(s=>s.stsl_type==='equation_function').stsl_styles;assert.ok(f.some(v=>v?.eqfs_c===command));f.forEach((v,i)=>{if(v)assert.equal(r.dsl_spacers[i],'\u0019');});const p=r.dsl_styleslices.find(s=>s.stsl_type==='paragraph').stsl_styles;p.forEach((v,i)=>{if(v)assert.equal(r.dsl_spacers[i],'\n');});const wrapper=JSON.parse(docsPayload(formula,doc).native);assert.ok(!('edi'in wrapper));assert.ok(!('edrk'in wrapper));assert.ok(!wrapper.data.includes('http'));});
test('Appunti misti inline e display',()=>{const r=data(String.raw`Italiano $x_i$ qui.
\[\frac{a}{b}\]
Fine.`);assert.match(r.dsl_spacers,/Italiano /);assert.equal([...r.dsl_spacers].filter(c=>c==='\u001a').length,2);assert.equal([...r.dsl_spacers].filter(c=>c==='\u001e').length,2);});
test('Strutture non supportate segnalate',()=>{assert.throws(()=>data(String.raw`\[\begin{matrix}a&b\\c&d\end{matrix}\]`),/non è ancora supportata/);assert.throws(()=>data(String.raw`\[\frac{a}{\]`));});

