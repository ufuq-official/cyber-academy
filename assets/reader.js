/* قارئ المحاضرات: يعرض ملف PDF صفحة بصفحة باستخدام PDF.js المستضاف محلياً في vendor/pdfjs. */
(function(){
'use strict';
const {icon,esc}=window.CA;
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const file=params.get('file')||'';
const entry=library.find(x=>x.file===file&&x.pdf!==false);
const valid=!!entry&&/^\d{2}\.pdf$/.test(file);
const subject=entry&&subjects.find(s=>s.id===entry.subject);
const abs=p=>new URL(p,document.baseURI).href;
const localUrl=abs('lectures/'+encodeURIComponent(file));
const raw='https://raw.githubusercontent.com/ufuq-official/cyber-academy/main/lectures/'+encodeURIComponent(file);
const PDFJS=abs('vendor/pdfjs/');
const requestedPage=Number(params.get('page'));

let lib=null,pdf=null,n=1,zoom=1,serial=0,renderTask=null,loadSerial=0,lastSource=null,selectedFile=null,timer=null,loadingTask=null;

$('prev').innerHTML=icon('chevron-right');$('next').innerHTML=icon('chevron-left');
$('minus').innerHTML=icon('zoom-out');$('plus').innerHTML=icon('zoom-in');$('fullscreen').innerHTML=icon('maximize');
$('native').insertAdjacentHTML('afterbegin',icon('external-link'));$('download').insertAdjacentHTML('afterbegin',icon('download'));$('lecture-page').insertAdjacentHTML('afterbegin',icon('file-text'));
if(!document.fullscreenEnabled)$('fullscreen').hidden=true;

function status(s,busy){$('status').innerHTML=(busy?'<span class="spinner" aria-hidden="true"></span> ':'')+esc(s)}
function controls(show){$('controls').hidden=!show;$('stage').hidden=!show}
function sync(){if(!pdf)return;$('page').value=n;$('page').max=pdf.numPages;$('count').textContent='من '+pdf.numPages;$('prev').disabled=n<=1;$('next').disabled=n>=pdf.numPages;$('minus').disabled=zoom<=.75;$('plus').disabled=zoom>=3}

if(valid){
  $('title').textContent=entry.title;
  document.title=entry.title+' | قارئ المحاضرات';
  $('crumbs').innerHTML='<a href="./">الرئيسية</a>'+icon('chevron-left')+'<a href="./?subject='+subject.id+'">'+esc(subject.name)+'</a>'+icon('chevron-left')+'<a href="./?lecture='+entry.id+'">'+esc(entry.no)+'</a>'+icon('chevron-left')+'<span aria-current="page">القارئ</span>';
  $('native').href=localUrl;$('download').href=localUrl;
  $('backup').href='https://github.com/ufuq-official/cyber-academy/blob/main/lectures/'+encodeURIComponent(file);
  $('lecture-page').href='./?lecture='+entry.id;$('lecture-page').hidden=false;
  window.CA.setActive('lecture:'+entry.id+':'+entry.subject);
}else{
  for(const id of ['native','download','retry'])$(id).hidden=true;
  status('لم تُحدَّد محاضرة صحيحة. ارجع إلى المكتبة أو افتح ملفاً من جهازك.');
  $('help').open=true;
}

async function engine(){
  if(lib)return lib;
  lib=await import(PDFJS+'pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.mjs';
  return lib;
}
async function fetchBytes(url){
  const controller=new AbortController(),t=setTimeout(()=>controller.abort(),45000);
  try{
    const r=await fetch(url,{signal:controller.signal});
    if(!r.ok)throw Error('HTTP '+r.status);
    const buf=await r.arrayBuffer();
    const head=new TextDecoder().decode(new Uint8Array(buf,0,Math.min(1024,buf.byteLength)));
    if(!head.includes('%PDF-'))throw Error('Not a PDF');
    return buf;
  }finally{clearTimeout(t)}
}
async function draw(){
  if(!pdf)return;
  const ticket=++serial;const previous=renderTask;
  if(previous){previous.cancel();try{await previous.promise}catch{}}
  if(ticket!==serial)return;
  sync();
  const page=await pdf.getPage(n);
  if(ticket!==serial)return;
  const box=$('stage'),canvas=$('canvas'),v=page.getViewport({scale:1});
  const avail=document.fullscreenElement===box?Math.min(box.clientWidth-24,(box.clientHeight-24)*v.width/v.height):box.clientWidth-16;
  const css=Math.max(160,avail)/v.width*zoom;
  const ratio=Math.min(window.devicePixelRatio||1,2);
  const scale=Math.min(css*ratio,Math.sqrt(4500000/(v.width*v.height)));
  const view=page.getViewport({scale});
  canvas.width=Math.max(1,Math.floor(view.width));canvas.height=Math.max(1,Math.floor(view.height));
  canvas.style.width=Math.floor(v.width*css)+'px';canvas.style.height=Math.floor(v.height*css)+'px';
  canvas.setAttribute('aria-label','الصفحة '+n+' من '+pdf.numPages);
  const task=page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport:view});
  renderTask=task;
  try{
    await task.promise;
    if(ticket===serial){
      status('الصفحة '+n+' من '+pdf.numPages);
      if(lastSource!=='local'){try{localStorage.setItem('caLastRead',JSON.stringify({file,page:n}))}catch{}}
      box.scrollLeft=0;box.scrollTop=0;
    }
  }catch(e){if(e&&e.name!=='RenderingCancelledException'&&ticket===serial)status('تعذّر عرض الصفحة. افتح الملف في المتصفح أو أعد المحاولة.')}
  finally{if(renderTask===task)renderTask=null;page.cleanup()}
}
function safeDraw(){draw().catch(()=>status('تعذّر رسم الصفحة. افتح الملف في المتصفح أو أعد المحاولة.'))}
async function openFile(local){
  const ticket=++loadSerial;++serial;
  if(renderTask){renderTask.cancel();try{await renderTask.promise}catch{}}
  if(loadingTask){try{await loadingTask.destroy()}catch{}}
  pdf=null;controls(false);status('جارٍ تحميل المحاضرة…',true);
  try{
    const api=await engine();
    if(ticket!==loadSerial)return;
    let data;
    if(local){data=await local.arrayBuffer();lastSource='local'}
    else{try{data=await fetchBytes(localUrl);lastSource='site'}catch{data=await fetchBytes(raw);lastSource='github'}}
    if(ticket!==loadSerial)return;
    const task=api.getDocument({data:new Uint8Array(data),isEvalSupported:false,enableXfa:false,verbosity:0,cMapUrl:PDFJS+'cmaps/',cMapPacked:true,standardFontDataUrl:PDFJS+'standard_fonts/'});
    loadingTask=task;
    const doc=await task.promise;
    if(ticket!==loadSerial){await doc.destroy();return}
    pdf=doc;
    n=local||!Number.isSafeInteger(requestedPage)?1:Math.max(1,Math.min(doc.numPages,requestedPage));
    zoom=1;controls(true);await draw();
  }catch(e){
    if(ticket!==loadSerial)return;
    status(navigator.onLine===false?'أنت غير متصل بالإنترنت وهذه المحاضرة غير محفوظة على جهازك بعد.':'تعذّر تحميل المحاضرة. افتح الملف في المتصفح أو حمّله من الأزرار بالأعلى، أو أعد المحاولة.');
    $('help').open=true;
  }
}
function go(p){if(!pdf)return;const t=Math.min(pdf.numPages,Math.max(1,Math.trunc(Number(p)||n)));if(t!==n){n=t;safeDraw()}else sync()}
$('prev').onclick=()=>go(n-1);
$('next').onclick=()=>go(n+1);
$('page').onchange=()=>go($('page').value);
$('plus').onclick=()=>{zoom=Math.min(3,zoom+.25);safeDraw()};
$('minus').onclick=()=>{zoom=Math.max(.75,zoom-.25);safeDraw()};
$('fit').onclick=()=>{zoom=1;safeDraw()};
$('fullscreen').onclick=()=>{const s=$('stage');if(document.fullscreenElement)document.exitFullscreen();else s.requestFullscreen?.().catch(()=>{})};
document.addEventListener('fullscreenchange',()=>{zoom=1;safeDraw()});
$('local').onchange=()=>{const f=$('local').files[0];if(f){selectedFile=f;openFile(f)}};
$('retry').onclick=()=>openFile(selectedFile);
window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(safeDraw,220)});
document.addEventListener('keydown',e=>{
  if(!pdf||e.altKey||e.ctrlKey||e.metaKey)return;
  const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'))return;
  /* الواجهة من اليمين لليسار: زر «التالية» على اليسار، لذا السهم الأيسر للتالية. */
  const map={ArrowLeft:1,PageDown:1,ArrowRight:-1,PageUp:-1};
  if(e.key in map){e.preventDefault();go(n+map[e.key])}
  else if(e.key==='Home'){e.preventDefault();go(1)}
  else if(e.key==='End'){e.preventDefault();go(pdf.numPages)}
  else if(e.key==='+'||e.key==='='){zoom=Math.min(3,zoom+.25);safeDraw()}
  else if(e.key==='-'){zoom=Math.max(.75,zoom-.25);safeDraw()}
});
if(valid)openFile(null);
})();
