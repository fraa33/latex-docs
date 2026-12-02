import {test} from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';import katex from 'katex';import {segments,convert} from './core.js';
const doc=new JSDOM('').window.document;
const formulas=[String.raw`P(T\mid A)=\frac{P(A\mid T)P(T)}{P(A)}`,String.raw`P(A\cup B)=P(A)+P(B)-P(A\cap B)`,String.raw`\sum_{i=1}^{n}P(X_i=x)`,String.raw`P(T=\infty)=\lim_{n\to\infty}P(T>n)`,String.raw`\frac{\binom{K}{k}\binom{N-K}{n-k}}{\binom{N}{n}}`,String.raw`\frac{\sqrt{1+\frac{x_i^2}{y^{n+1}}}}{(1+x)^2}`];
for(const [i,f]of formulas.entries())test('Formula '+(i+1)+': parsing, rendering, testo',()=>{const s=segments('\\['+f+'\\]');assert.equal(s.length,1);assert.equal(s[0].display,true);assert.match(katex.renderToString(f),/katex/);const text=convert('\\['+f+'\\]',doc);assert.ok(text.length);assert.ok(!text.includes('\\'));});
test('Appunti misti e delimitatori',()=>{const s=segments('La probabilità $P(A)$ è:\n\\[\\frac{1}{2}\\]\ndove \\(x^2\\) conta.');assert.equal(s.filter(x=>x.type==='math').length,3);assert.deepEqual(s.filter(x=>x.type==='math').map(x=>x.display),[false,true,false]);assert.match(convert('Ciao $x^2$!',doc),/Ciao x²!/);});
test('Testo ordinario conservato',()=>{for(const s of ['Prezzo $5 e $10','file_nome (test) [ok]','C:\\Users\\nome','testo $ non chiuso'])assert.equal(segments(s)[0].type,'text');});
test('Formule senza delimitatori',()=>{for(const f of [String.raw`\frac{a}{b}`,'x^2','x_i',String.raw`\sqrt{x}`,String.raw`P(A^c)`,String.raw`\mathbb{R}`])assert.equal(segments(f)[0].type,'math');});
test('LaTeX invalido segnalato',()=>{assert.throws(()=>convert(String.raw`\[\frac{a}{\]`,doc));});
test('Simboli Unicode',()=>assert.equal(convert(String.raw`\alpha+\beta+\lambda+\mu+\sigma+\infty+\leq+\geq+\neq+\mid+\times+\rightarrow`,doc),'α+β+λ+μ+σ+∞+≤+≥+≠+∣+×+→'));

test('Input vuoto e spazi conservati',()=>{
  assert.deepEqual(segments(''),[]);
  assert.equal(convert('',doc),'');
  assert.equal(convert('  \n  ',doc),'  \n  ');
});
test('Formule adiacenti e testo ai confini',()=>{
  const input=String.raw`Prima \(x\)\[y\] dopo`;
  assert.deepEqual(segments(input),[
    {type:'text',value:'Prima '},
    {type:'math',value:'x',display:false},
    {type:'math',value:'y',display:true},
    {type:'text',value:' dopo'}
  ]);
  assert.equal(convert(input,doc),'Prima xy dopo');
});

test('Delimitatori dopo sequenze pari e dispari di backslash',()=>{
  const paired=String.raw`Prima \\$x$ dopo`;
  assert.deepEqual(segments(paired),[
    {type:'text',value:String.raw`Prima \\`},
    {type:'math',value:'x',display:false},
    {type:'text',value:' dopo'}
  ]);
  assert.deepEqual(segments(String.raw`Prima \$5 dopo`),[{type:'text',value:String.raw`Prima \$5 dopo`}]);
  const display=String.raw`$$x\\$$ fine`;
  assert.deepEqual(segments(display),[
    {type:'math',value:String.raw`x\\`,display:true},
    {type:'text',value:' fine'}
  ]);
  assert.deepEqual(segments(String.raw`$x\$y$`),[{type:'math',value:String.raw`x\$y`,display:false}]);
});
