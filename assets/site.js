/*
 * Cyber Academy — السكربت المشترك لكل الصفحات:
 * القائمة الجانبية (ثابتة على الحاسوب ودرج من اليمين على الجوال)، الشريط السفلي،
 * إعدادات المظهر، التذييل، والعمل دون اتصال (Service Worker).
 * يعتمد على: assets/icons.js و library.js (لقائمة المواد).
 */
(function(){
'use strict';
const VERSION='0.7';
const d=document, root=d.documentElement, icon=window.caIcon;
const page=d.body.dataset.page||'';
const subjectsList=typeof subjects!=='undefined'?subjects:[];
const lectures=typeof library!=='undefined'?library:[];

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={
  get(k,f){try{const v=localStorage.getItem(k);return v===null?f:JSON.parse(v)}catch{return f}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}},
  raw(k,f){try{const v=localStorage.getItem(k);return v===null?f:v}catch{return f}},
  setRaw(k,v){try{localStorage.setItem(k,v)}catch{}}
};

/* ---------- القائمة ---------- */
const nav=[
  {key:'home',href:'./',label:'الرئيسية',icon:'house'},
  {key:'all',href:'./?view=all',label:'كل المحاضرات',icon:'library-big'},
  {key:'study',href:'study.html',label:'مركز الدراسة',icon:'graduation-cap'},
  {key:'tools',href:'./?view=tools',label:'مختبر الأدوات',icon:'flask-conical'}
];
const bottom=[
  {key:'home',href:'./',label:'الرئيسية',icon:'house'},
  {key:'all',href:'./?view=all',label:'المحاضرات',icon:'library-big'},
  {key:'study',href:'study.html',label:'الدراسة',icon:'graduation-cap'},
  {key:'tools',href:'./?view=tools',label:'الأدوات',icon:'flask-conical'}
];
function link(item,extra){
  return '<a class="nav-link" href="'+item.href+'" data-nav="'+item.key+'"'+(extra||'')+'>'+icon(item.icon)+'<span>'+esc(item.label)+'</span></a>';
}
function radio(name,value,label,checked,swatch){
  return '<label><input type="radio" name="'+name+'" value="'+value+'"'+(checked?' checked':'')+'><span>'+(swatch?'<i class="swatch sw-'+value+'"></i>':'')+esc(label)+'</span></label>';
}
function renderShell(){
  const main=d.querySelector('.main');
  if(!main)return;
  const pref=root.dataset.themePref||'system', accent=root.dataset.accent||'default', font=store.raw('caUiFont','100');
  const brand='<a class="brand" href="./" aria-label="Cyber Academy — الصفحة الرئيسية"><span class="brand-mark">'+icon('shield-check')+'</span><span class="brand-text"><b class="ltr">CYBER ACADEMY</b><small>المرحلة الأولى · الأمن السيبراني</small></span></a>';
  const subjectLinks=subjectsList.map(s=>'<a class="nav-link" href="./?subject='+s.id+'" data-nav="subject:'+s.id+'" data-subject="'+s.id+'"><span class="dot">'+icon(s.icon)+'</span><span>'+esc(s.name)+'</span><span class="count">'+lectures.filter(l=>l.subject===s.id).length+'</span></a>').join('');
  const sidebar='<aside class="sidebar" id="sidebar" aria-label="القائمة الرئيسية">'+
    '<div class="sidebar-head">'+brand+'<button type="button" class="btn btn-ghost btn-icon sidebar-close" data-close-menu aria-label="إغلاق القائمة">'+icon('x')+'</button></div>'+
    '<nav class="nav-group" aria-label="أقسام الموقع">'+nav.map(n=>link(n)).join('')+'</nav>'+
    (subjectLinks?'<nav class="nav-group" aria-label="المواد الدراسية"><div class="nav-label">المواد الدراسية</div>'+subjectLinks+'</nav>':'')+
    '<details class="settings-box"><summary>'+icon('settings')+'<span>الإعدادات والمظهر</span></summary><div class="settings">'+
      '<fieldset><legend>المظهر</legend><div class="seg">'+radio('ca-theme','light','فاتح',pref==='light')+radio('ca-theme','dark','داكن',pref==='dark')+radio('ca-theme','system','تلقائي',pref==='system')+'</div></fieldset>'+
      '<fieldset><legend>لون الواجهة</legend><div class="seg">'+radio('ca-accent','default','أخضر',accent==='default','#2a8c6c')+radio('ca-accent','violet','بنفسجي',accent==='violet','#7e5bc2')+radio('ca-accent','amber','ذهبي',accent==='amber','#c98a1e')+'</div></fieldset>'+
      '<fieldset><legend>حجم الخط</legend><div class="seg">'+radio('ca-font','90','صغير',font==='90')+radio('ca-font','100','عادي',font==='100')+radio('ca-font','115','كبير',font==='115')+radio('ca-font','130','أكبر',font==='130')+'</div></fieldset>'+
      '<small>تُحفظ التفضيلات على هذا الجهاز فقط.</small>'+
    '</div></details>'+
    '<div class="sidebar-foot">إعداد وتطوير: <b>عباس الموسوي</b><br><a href="https://www.instagram.com/wm3h/" target="_blank" rel="noopener noreferrer">تواصل معنا أو أبلغ عن خطأ ↗</a></div>'+
  '</aside>';
  const topbar='<header class="topbar">'+
    '<button type="button" class="btn btn-ghost btn-icon" id="menu-button" aria-label="فتح القائمة" aria-expanded="false" aria-controls="sidebar">'+icon('menu')+'</button>'+
    brand+
    '<button type="button" class="btn btn-ghost btn-icon" id="theme-toggle" aria-label="تبديل الوضع الداكن">'+icon(root.dataset.theme==='dark'?'sun':'moon')+'</button>'+
  '</header>';
  const bottomNav='<nav class="bottom-nav" aria-label="التنقل السريع">'+bottom.map(b=>'<a href="'+b.href+'" data-nav="'+b.key+'">'+icon(b.icon)+'<span>'+esc(b.label)+'</span></a>').join('')+'</nav>';
  const footer='<footer class="footer">مبادرة طلابية مستقلة وغير رسمية · حقوق المحاضرات لأصحابها، ونُشرت بإذنهم.<br>إعداد وتطوير المنصة: <b>عباس الموسوي</b> · <a href="https://www.instagram.com/wm3h/" target="_blank" rel="noopener noreferrer" class="ltr">@WM3H</a> · الإصدار '+VERSION+'</footer>';
  d.body.insertAdjacentHTML('afterbegin','<a class="skip-link" href="#content">تخطَّ إلى المحتوى</a>');
  const app=d.querySelector('.app');
  app.insertAdjacentHTML('afterbegin',sidebar);
  main.insertAdjacentHTML('afterbegin',topbar);
  main.insertAdjacentHTML('beforeend',footer);
  app.insertAdjacentHTML('afterend','<div class="scrim" data-close-menu></div>'+bottomNav);
}

/* ---------- الدرج على الجوال ---------- */
let lastFocus=null;
function setMenu(open){
  const btn=d.getElementById('menu-button'), side=d.getElementById('sidebar'), main=d.querySelector('.main');
  if(!btn||!side)return;
  const mobile=!matchMedia('(min-width:1024px)').matches;
  open=open&&mobile;
  root.classList.toggle('menu-open',open);
  btn.setAttribute('aria-expanded',String(open));
  if(mobile){
    side.toggleAttribute('inert',!open);
    main.toggleAttribute('inert',open);
    d.querySelector('.bottom-nav')?.toggleAttribute('inert',open);
    if(open){lastFocus=d.activeElement;side.setAttribute('role','dialog');side.setAttribute('aria-modal','true');const f=side.querySelector('[data-close-menu]')||side;requestAnimationFrame(()=>f.focus())}
    else{side.removeAttribute('role');side.removeAttribute('aria-modal');if(lastFocus&&lastFocus.focus)lastFocus.focus();lastFocus=null}
  }else{
    side.removeAttribute('inert');main.removeAttribute('inert');d.querySelector('.bottom-nav')?.removeAttribute('inert');
    side.removeAttribute('role');side.removeAttribute('aria-modal');
  }
}
function bindMenu(){
  d.getElementById('menu-button')?.addEventListener('click',()=>setMenu(true));
  d.addEventListener('click',e=>{
    if(e.target.closest('[data-close-menu]'))setMenu(false);
    else if(root.classList.contains('menu-open')&&e.target.closest('#sidebar a'))setMenu(false);
  });
  d.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('menu-open'))setMenu(false)});
  matchMedia('(min-width:1024px)').addEventListener?.('change',()=>setMenu(false));
  setMenu(false);
}

/* ---------- المظهر ---------- */
const media=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){
  const pref=store.raw('caUiTheme','system');
  const dark=pref==='dark'||(pref!=='light'&&media.matches);
  root.dataset.themePref=['light','dark'].includes(pref)?pref:'system';
  root.dataset.theme=dark?'dark':'light';
  const accent=store.raw('caUiAccent','default');
  root.dataset.accent=['violet','amber'].includes(accent)?accent:'default';
  const font=store.raw('caUiFont','100');
  root.style.fontSize=(['90','100','115','130'].includes(font)?font:'100')+'%';
  const t=d.getElementById('theme-toggle');
  if(t){t.innerHTML=icon(dark?'sun':'moon');t.setAttribute('aria-label',dark?'التبديل إلى الوضع الفاتح':'التبديل إلى الوضع الداكن')}
  for(const [name,val] of [['ca-theme',root.dataset.themePref],['ca-accent',root.dataset.accent],['ca-font',font]]){
    const r=d.querySelector('input[name="'+name+'"][value="'+val+'"]');if(r)r.checked=true;
  }
  const meta=d.querySelector('meta[name="theme-color"]');
  if(meta)meta.content=dark?'#0d1817':'#f5f3ec';
}
function bindTheme(){
  d.addEventListener('change',e=>{
    const t=e.target;if(!t.name)return;
    const key={'ca-theme':'caUiTheme','ca-accent':'caUiAccent','ca-font':'caUiFont'}[t.name];
    if(key){store.setRaw(key,t.value);applyTheme()}
  });
  d.getElementById('theme-toggle')?.addEventListener('click',()=>{store.setRaw('caUiTheme',root.dataset.theme==='dark'?'light':'dark');applyTheme()});
  media.addEventListener?.('change',applyTheme);
  window.addEventListener('storage',e=>{if(e.key&&e.key.startsWith('caUi'))applyTheme()});
  window.addEventListener('pageshow',applyTheme);
}

/* ---------- تمييز الصفحة الحالية ---------- */
function setActive(key){
  d.querySelectorAll('[data-nav]').forEach(a=>{
    const k=a.dataset.nav;
    const deep=!!key&&(key.startsWith('subject:')||key.startsWith('lecture:'));
    const on=k===key||(deep&&k==='all'&&!!a.closest('.bottom-nav'))||(!!key&&key.startsWith('lecture:')&&k==='subject:'+key.split(':')[2]);
    if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
}

/* ---------- رسائل قصيرة ---------- */
let toastTimer=null;
function toast(msg,ms){
  d.querySelector('.toast')?.remove();
  const el=d.createElement('div');el.className='toast';el.setAttribute('role','status');el.textContent=msg;
  d.body.append(el);clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.remove(),ms||3500);
}

/* ---------- الطباعة: فتح الأقسام المطوية ---------- */
let reopened=[];
window.addEventListener('beforeprint',()=>{reopened=[...d.querySelectorAll('details.disclosure:not([open])')];reopened.forEach(x=>x.open=true)});
window.addEventListener('afterprint',()=>{reopened.forEach(x=>x.open=false);reopened=[]});

/* ---------- العمل دون اتصال ---------- */
function registerSW(){
  if(!('serviceWorker' in navigator))return;
  if(location.protocol!=='https:'&&location.hostname!=='localhost'&&location.hostname!=='127.0.0.1')return;
  window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});
}
window.addEventListener('offline',()=>toast('أنت غير متصل بالإنترنت. الصفحات والمحاضرات المحفوظة ما زالت متاحة.'));
window.addEventListener('online',()=>toast('عاد الاتصال بالإنترنت.',2000));

/* ملفات PDF المحفوظة للقراءة دون اتصال */
const PDF_CACHE='ca-pdfs';
async function cachedPdfs(){
  const set=new Set();
  try{if(!('caches' in window))return set;const c=await caches.open(PDF_CACHE);for(const r of await c.keys()){const m=r.url.match(/lectures\/([^/?#]+\.pdf)/);if(m)set.add(decodeURIComponent(m[1]))}}catch{}
  return set;
}
async function savePdf(file){
  if(!('caches' in window))throw Error('unsupported');
  const url=new URL('lectures/'+encodeURIComponent(file),d.baseURI).href;
  const c=await caches.open(PDF_CACHE);
  const r=await fetch(url);
  if(!r.ok)throw Error('HTTP '+r.status);
  await c.put(url,r);
}
async function removePdf(file){
  if(!('caches' in window))return;
  const c=await caches.open(PDF_CACHE);
  await c.delete(new URL('lectures/'+encodeURIComponent(file),d.baseURI).href);
}

window.CA={VERSION,esc,store,icon,setActive,toast,cachedPdfs,savePdf,removePdf,setMenu};

renderShell();bindMenu();bindTheme();applyTheme();registerSW();
if(page&&page!=='home')setActive(page);
})();
