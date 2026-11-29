import {docsPayload,DOCS_MIME} from './docs-clipboard.js';
import katex from 'katex';
import 'katex/dist/katex.min.css';

import {segments,convert} from './core.js';
import './style.css';
const input=document.querySelector('#input'),preview=document.querySelector('#preview'),status=document.querySelector('#status');
const examples={Bayes:'La probabilità condizionata è:\n\n\\[P(T\\mid A)=\\frac{P(A\\mid T)P(T)}{P(A)}\\]\n\ndove $P(T)$ rappresenta la probabilità iniziale.',Unione:'\\[P(A\\cup B)=P(A)+P(B)-P(A\\cap B)\\]',Sommatoria:'\\[\\sum_{i=1}^{n}P(X_i=x)\\]',Limite:'\\[P(T=\\infty)=\\lim_{n\\to\\infty}P(T>n)\\]',Binomiale:'\\[\\frac{\\binom{K}{k}\\binom{N-K}{n-k}}{\\binom{N}{n}}\\]'};
let errors=0;
function resizeInput(){input.style.height='auto';input.style.height=Math.max(112,input.scrollHeight)+'px';}
window.addEventListener('resize',resizeInput);
function update(){errors=0;preview.replaceChildren();for(const s of segments(input.value)){if(s.type==='text'){preview.append(document.createTextNode(s.value));continue;}const el=document.createElement(s.display?'div':'span');el.className=s.display?'display-math':'inline-math';try{katex.render(s.value,el,{displayMode:s.display,throwOnError:true,trust:false,strict:'ignore'});}catch(e){errors++;el.className='error';el.textContent='Formula incompleta o non valida. Controlla parentesi e comandi.';el.title=e.message;}preview.append(el);}document.querySelector('#count').textContent=input.value.length+' caratteri · '+segments(input.value).filter(s=>s.type==='math').length+' formule';for(const id of ['copy','native'])document.getElementById(id).disabled=!input.value.trim()||errors>0;try{localStorage.setItem('latex-docs-notes',input.value);}catch{}resizeInput();status.textContent=errors?'Correggi le formule segnalate prima di copiare.':'';}
for(const [name,value] of Object.entries(examples)){const b=document.createElement('button');b.textContent=name;b.onclick=()=>{input.value=value;update();};document.querySelector('#examples').append(b);}
async function copyText(){
 if(errors||!input.value.trim())return;
 try{const text=convert(input.value,document).replace(/\r\n?/g,'\n').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();await navigator.clipboard.writeText(text);status.textContent='Testo copiato! Incolla in Google Docs con Ctrl+V.';}
 catch(e){status.textContent='Copia non riuscita: '+e.message;}
}
document.querySelector('#copy').onclick=copyText;
document.querySelector('#clear').onclick=()=>{input.value='';update();input.focus();};
input.oninput=update;document.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key==='Enter'){e.preventDefault();document.querySelector('#native').click();}});
try{input.value=localStorage.getItem('latex-docs-notes')??examples.Bayes;}catch{input.value=examples.Bayes;}update();
const themeButton=document.querySelector('#theme');
let dark=window.matchMedia('(prefers-color-scheme: dark)').matches;
try{const saved=localStorage.getItem('latex-docs-theme');if(saved)dark=saved==='dark';}catch{}
function applyTheme(){document.documentElement.dataset.theme=dark?'dark':'light';themeButton.textContent=dark?'Tema chiaro':'Tema scuro';themeButton.setAttribute('aria-pressed',String(dark));themeButton.setAttribute('aria-label',dark?'Attiva il tema chiaro':'Attiva il tema scuro');}
themeButton.onclick=()=>{dark=!dark;applyTheme();try{localStorage.setItem('latex-docs-theme',dark?'dark':'light');}catch{}};
applyTheme();


document.querySelector('#native').onclick=()=>{if(errors||!input.value.trim())return;try{const payload=docsPayload(input.value,document);const range=document.createRange();range.selectNodeContents(preview);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);preview.focus();status.textContent=['Anteprima selezionata: premi Ctrl+C, poi Ctrl+V in Google Docs.',...payload.warnings].join(' ');}catch(e){status.textContent=e.message;}};

// La copia manuale dell’anteprima usa lo stesso formato matematico.
preview.tabIndex=0;
preview.addEventListener('copy',e=>{try{const payload=docsPayload(input.value,document);e.preventDefault();e.clipboardData.setData(DOCS_MIME,payload.native);e.clipboardData.setData('text/plain',payload.plain);status.textContent=['Equazioni copiate per Google Docs.',...payload.warnings].join(' ');}catch(err){e.preventDefault();status.textContent=err.message;}});


