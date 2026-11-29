import katex from 'katex';
import {segments,convert} from './core.js';
import {isCasesTable,isAlignedTable} from './math-layout.js';
export const DOCS_MIME='application/x-vnd.google-docs-document-slice-clip+wrapped';
export function docsPayload(input,doc){
 let spacers='';const functions=[],equations=[],paragraphs=[],warnings=new Set();
 const append=s=>{spacers+=s;};
 const fn=(command,args)=>{functions[spacers.length]={eqfs_c:command};append('\u0019');args.forEach((arg,i)=>{if(i)append('\u001d');arg();});append('\u001b');};
 function visit(n){const c=[...n.children];const child=i=>()=>visit(c[i]);switch(n.localName){
  case 'annotation':return;
  case 'math':case 'semantics':case 'mstyle':case 'mpadded':c.forEach(visit);return;
  case 'mrow':for(let i=0;i<c.length;i++){if(c[i].localName==='mo'&&c[i].textContent==='('&&c[i+1]?.localName==='mfrac'&&c[i+1].getAttribute('linethickness')==='0px'&&c[i+2]?.textContent===')'){const args=[...c[i+1].children];fn('\\binomab',args.map(arg=>()=>visit(arg)));i+=2;}else visit(c[i]);}return;
  case 'mi':case 'mo':case 'mn':case 'mtext':{const specials={C:'ℂ',H:'ℍ',N:'ℕ',P:'ℙ',Q:'ℚ',R:'ℝ',Z:'ℤ'};const value=n.textContent;append(n.getAttribute('mathvariant')==='double-struck'?[...value].map(char=>specials[char]||(/[A-Z]/.test(char)?String.fromCodePoint(0x1d538+char.charCodeAt(0)-65):/[a-z]/.test(char)?String.fromCodePoint(0x1d552+char.charCodeAt(0)-97):/\d/.test(char)?String.fromCodePoint(0x1d7d8+Number(char)):char)).join(''):value);return;}
  case 'mspace':append(' ');return;
  case 'msub':fn('\\subscript',[child(0),child(1)]);return;
  case 'msup':fn('\\superscript',[child(0),child(1)]);return;
  case 'msubsup':fn('\\superscript',[()=>fn('\\subscript',[child(0),child(1)]),child(2)]);return;
  case 'mfrac':if(n.getAttribute('linethickness')==='0px')throw Error('La pila senza parentesi non è supportata dalla copia diretta. Usa il file con equazioni.');fn('\\frac',[child(0),child(1)]);return;
  case 'mtable':if(isCasesTable(n)){warnings.add('Cases viene copiato nella stessa equazione con valori e condizioni separati da ;. L’anteprima conserva le righe con la graffa.');c.forEach((row,i)=>{if(i)append('; ');[...row.children].forEach((cell,j)=>{if(j)append(' ');visit(cell);});});return;}if(isAlignedTable(n)){for(let parent=n.parentElement;parent&&parent.localName!=='math';parent=parent.parentElement){if(!['semantics','mrow','mstyle'].includes(parent.localName))throw Error('Aligned annidato in una struttura non supportata dalla copia diretta.');}warnings.add('Aligned viene copiato come equazioni modificabili su righe separate; Google Docs non conserva l’allineamento delle colonne con &.');c.forEach((row,i)=>{if(i){append('\u001e');newline();equations[spacers.length]={eqs_p:'$'};append('\u001a');}const cells=[...row.children];cells.forEach((cell,j)=>{if(j>0&&j%2===0)append('   ');visit(cell);});});return;}if(n.getAttribute('rowspacing')!=='0.1em'||c.some(row=>row.children.length!==1))throw Error('Questa tabella matematica non è ancora supportata dalla copia diretta.');warnings.add('In Google Docs le righe di substack sono nello stesso pedice, separate da ;. L’anteprima e il file con equazioni conservano le righe sovrapposte.');c.forEach((row,i)=>{if(i)append('; ');visit(row);});return;
  case 'mtr':case 'mtd':c.forEach(visit);return;
  case 'msqrt':fn('\\sqrt',[()=>c.forEach(visit)]);return;
  case 'mover':if(['→','←','↔','⇒','⇐','⇔'].includes(c[0].textContent)){fn('\\superscript',[child(0),child(1)]);warnings.add('In Google Docs l’annotazione della freccia viene copiata come esponente della freccia; nell’anteprima resta centrata sopra.');return;}throw Error('Questa annotazione matematica non è ancora supportata dalla copia diretta.');
  case 'munder':if(c[0].textContent.replace(/\u2061/g,'')==='lim'){fn('\\lima',[child(1)]);return;}fn('\\subscript',[child(0),child(1)]);return;
  case 'munderover':if(c[0].textContent==='∑'){fn('\\sumab',[child(1),child(2)]);return;}if(['⋂','⋃','∏','∐','⋁','⋀','⨁','⨂','⨀','⨄','⨆'].includes(c[0].textContent)){fn('\\superscript',[()=>fn('\\subscript',[child(0),child(1)]),child(2)]);warnings.add('Nella copia Google Docs i limiti di '+c[0].textContent+' sono indici ed esponenti laterali; nell’anteprima restano sotto e sopra.');return;}throw Error('Questo operatore con limiti non è ancora supportato dalla copia diretta.');
  default:throw Error('Questa struttura non è ancora supportata dalla copia diretta ('+n.localName+'). Usa il file con equazioni.');
 }}
 const newline=()=>{paragraphs[spacers.length]={ps_al:0,ps_ls:1,ps_sa:0,ps_sb:0};append('\n');};
 for(const s of segments(input)){
  if(s.type==='text'){const lines=s.value.replace(/\r\n?/g,'\n').replace(/\n{3,}/g,'\n\n').split('\n');lines.forEach((line,i)=>{if(i)newline();append(line.replace(/[\u0000-\u001f]/g,''));});}
  else{if(s.display&&spacers&&!spacers.endsWith('\n'))newline();equations[spacers.length]={eqs_p:'$'};append('\u001a');const host=doc.createElement('div');host.innerHTML=katex.renderToString(s.value,{output:'mathml',displayMode:s.display,throwOnError:true,trust:false,strict:'ignore'});visit(host.querySelector('math'));append('\u001e');if(s.display)newline();}
 }
 if(!spacers.endsWith('\n'))newline();
 const resolved={dsl_spacers:spacers,dsl_styleslices:[{stsl_type:'equation',stsl_styles:equations},{stsl_type:'equation_function',stsl_styles:functions},{stsl_type:'text',stsl_styles:[{ts_fs:11,ts_ff:'Arial',ts_fgc2:{clr_type:0,hclr_color:'#000000'}}]},{stsl_type:'paragraph',stsl_styles:paragraphs}],dsl_metastyleslices:[],dsl_entitymap:{},dsl_entitypositionmap:{},dsl_entitytypemap:{},dsl_relateddocslices:{},dsl_nestedmodelmap:{}};
 return {native:JSON.stringify({data:JSON.stringify({resolved,autotext_content:{}}),dct:'kix',ds:false,cses:false,sm:'other',si:''}),plain:convert(input,doc).replace(/\n{3,}/g,'\n\n').trim(),warnings:[...warnings]};
}

