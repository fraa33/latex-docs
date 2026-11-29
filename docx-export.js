import katex from 'katex';
import {Document,Paragraph,TextRun,Packer,XmlComponent,Math as Equation,MathRun,MathFraction,MathRadical,MathSubScript,MathSuperScript,MathSubSuperScript,MathLimitLower,MathLimitUpper} from 'docx';
import {segments,normalizeMath} from './core.js';
import {isAlignedTable} from './math-layout.js';
class MathRows extends XmlComponent {constructor(rows){super('m:eqArr');for(const children of rows){const row=new MathRow(children);this.root.push(row);}}}
class MathRow extends XmlComponent {constructor(children){super('m:e');this.root.push(...children);}}
export function equation(source,doc){
 const host=doc.createElement('div');host.innerHTML=katex.renderToString(normalizeMath(source),{output:'mathml',throwOnError:true,trust:false,strict:'ignore'});
 function visit(node){
  const children=[...node.children];const all=()=>children.flatMap(visit);const child=i=>children[i]?visit(children[i]):[];
  switch(node.localName){
   case 'annotation':return [];
   case 'math':case 'semantics':case 'mrow':case 'mstyle':return all();
   case 'mi':case 'mn':case 'mo':return [new MathRun(node.textContent)];
   case 'mtext':return [new MathRun({text:node.textContent,normalText:true})];
   case 'mspace':return [new MathRun(' ')];
   case 'mtable':if(!isAlignedTable(node)&&(node.getAttribute('rowspacing')!=='0.1em'||children.some(row=>row.children.length!==1)))throw Error('Questa tabella matematica non è ancora supportata nel file Word.');return [new MathRows(children.map(row=>[...row.children].flatMap((cell,i)=>[...(i>0&&i%2===0?[new MathRun('   ')]:[]),...[...cell.children].flatMap(visit)])))];
   case 'mfrac':return [new MathFraction({numerator:child(0),denominator:child(1),type:node.getAttribute('linethickness')==='0px'?'noBar':'stacked'})];
   case 'msqrt':return [new MathRadical({children:all()})];
   case 'mroot':return [new MathRadical({children:child(0),degree:child(1)})];
   case 'msub':return [new MathSubScript({children:child(0),subScript:child(1)})];
   case 'msup':return [new MathSuperScript({children:child(0),superScript:child(1)})];
   case 'msubsup':return [new MathSubSuperScript({children:child(0),subScript:child(1),superScript:child(2)})];
   case 'munder':return [new MathLimitLower({children:child(0),limit:child(1)})];
   case 'mover':if(node.getAttribute('accent')==='true')throw Error('Gli accenti matematici non sono ancora supportati nell’esportazione Word.');return [new MathLimitUpper({children:child(0),limit:child(1)})];
   case 'munderover':return [new MathLimitUpper({children:[new MathLimitLower({children:child(0),limit:child(1)})],limit:child(2)})];
   default:throw Error('Questa struttura matematica non è ancora supportata nel file Word ('+node.localName+'). Usa una formula più semplice.');
  }
 }
 return new Equation({children:visit(host.querySelector('math'))});
}
export async function exportDocx(input,doc){
 const paragraphs=[];let current=[];
 const flush=()=>{if(current.length){paragraphs.push(new Paragraph({children:current,spacing:{after:100}}));current=[];}};
 for(const s of segments(input)){
  if(s.type==='math'){const math=equation(s.value,doc);if(s.display){flush();paragraphs.push(new Paragraph({children:[math],spacing:{before:80,after:100}}));}else current.push(math);}
  else{const lines=s.value.replace(/\r\n?/g,'\n').replace(/\n{3,}/g,'\n\n').split('\n');for(let i=0;i<lines.length;i++){if(i)flush();if(lines[i])current.push(new TextRun({text:lines[i],color:'000000'}));}}
 }
 flush();if(!paragraphs.length)throw Error('Inserisci del testo o una formula.');
 return Packer.toBlob(new Document({styles:{default:{document:{run:{font:'Calibri',size:24,color:'000000'}}}},sections:[{children:paragraphs}]}));
}
