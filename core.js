import katex from 'katex';
import {isAlignedTable} from './math-layout.js';
export function normalizeMath(source){let result='',slashes=0;for(const char of source){if(char==='%'&&slashes%2===0)result+='\\';result+=char;slashes=char==='\\'?slashes+1:0;}return result;}
// An odd run of preceding backslashes escapes a delimiter; an even run does not.
function isEscaped(input,index){let count=0;while(index>0&&input[--index]==='\\')count++;return count%2===1;}
export function segments(input) {
 const out=[]; let pos=0, start=0;
 const tokens=[['$$','$$',true],['\\[','\\]',true],['\\(','\\)',false],['$','$',false]];
 while(pos<input.length){
  const token=tokens.find(([o])=>input.startsWith(o,pos) && !isEscaped(input,pos));
  if(!token){pos++;continue;}
  const [open,close,display]=token; let end=pos+open.length;
  while((end=input.indexOf(close,end))!==-1 && isEscaped(input,end))end+=close.length;
  if(end===-1){pos+=open.length;continue;}
  const body=input.slice(pos+open.length,end);
  if(open==='$' && (!body.trim()||/^\s*\d[\d.,\s]*$/.test(body)||body.includes('\n'))){pos++;continue;}
  if(pos>start)out.push({type:'text',value:input.slice(start,pos)});
  out.push({type:'math',value:normalizeMath(body),display});pos=end+close.length;start=pos;
 }
 if(start<input.length)out.push({type:'text',value:input.slice(start)});
 if(out.length===1 && out[0].type==='text'){
  const s=normalizeMath(input.trim());
  if(/\\[a-zA-Z]+|^[a-zA-Z](?:\^|_)[{\w]|^[A-Z]\([^\s]*\^[^\s]*\)$/.test(s) && !/\n\s*\n/.test(s) && !/\b(?:sono|dove|questo|percorso)\b/i.test(s)){try{katex.renderToString(s,{throwOnError:true,trust:false});return [{type:'math',value:s,display:true}];}catch{if(s.startsWith('\\frac')||s.startsWith('\\sqrt'))return [{type:'math',value:s,display:true}];}}
 }
 return out;
}
const supers='⁰¹²³⁴⁵⁶⁷⁸⁹',subs='₀₁₂₃₄₅₆₇₈₉';
function script(s,up){const map=up?{'n':'ⁿ','i':'ⁱ','+':'⁺','-':'⁻','=':'⁼','(':'⁽',')':'⁾'}:{'i':'ᵢ','n':'ₙ','x':'ₓ','a':'ₐ','e':'ₑ','k':'ₖ','+':'₊','-':'₋','=':'₌','(':'₍',')':'₎'};const chars=[...s];return chars.every(c=>/\d/.test(c)||map[c])?chars.map(c=>/\d/.test(c)?(up?supers:subs)[+c]:map[c]).join(''):(up?'^':'_')+'('+s+')';}
export function mathText(source,doc){
 const markup=katex.renderToString(normalizeMath(source),{output:'mathml',throwOnError:true,trust:false,strict:'ignore'});
 const host=doc.createElement('div');host.innerHTML=markup;
 function walk(n){if(n.nodeType===3)return n.textContent;const c=[...n.children];const w=i=>c[i]?walk(c[i]):'';switch(n.localName){case 'annotation':return '';case 'mfrac':return '('+w(0)+')/('+w(1)+')';case 'msqrt':return '√('+c.map(walk).join('')+')';case 'mroot':return 'root('+w(1)+'; '+w(0)+')';case 'msup':return w(0)+script(w(1),true);case 'msub':return w(0)+script(w(1),false);case 'msubsup':return w(0)+script(w(1),false)+script(w(2),true);case 'munder':return w(0)+'_('+w(1)+')';case 'mover':return w(0)+'^('+w(1)+')';case 'munderover':return w(0)+'_('+w(1)+')^('+w(2)+')';case 'mtable':return c.map(walk).join(isAlignedTable(n)?'\n':'; ');case 'mtr':return c.map(walk).join(', ');case 'mspace':return ' ';default:return c.length?c.map(walk).join(''):n.textContent;}}
 return walk(host.querySelector('math'));
}
export function convert(input,doc){return segments(input).map(s=>s.type==='text'?s.value:mathText(s.value,doc)).join('');}



