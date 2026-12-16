/*
 * Cyber Academy — السكربت المشترك لكل الصفحات:
 * القائمة الجانبية (ثابتة على الحاسوب ودرج من اليمين على الجوال)، الشريط السفلي،
 * إعدادات المظهر، التذييل، والعمل دون اتصال (Service Worker).
 * يعتمد على: assets/icons.js و library.js (لقائمة المواد).
 */
(function(){
'use strict';
const VERSION='0.9';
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
  {key:'schedule',href:'schedule.html',label:'الجدول الأسبوعي',icon:'calendar-days'},
  {key:'study',href:'study.html',label:'مركز الدراسة',icon:'graduation-cap'},
  {key:'tools',href:'./?view=tools',label:'مختبر الأدوات',icon:'flask-conical'}
];
const bottom=[
  {key:'home',href:'./',label:'الرئيسية',icon:'house'},
  {key:'all',href:'./?view=all',label:'المحاضرات',icon:'library-big'},
  {key:'schedule',href:'schedule.html',label:'الجدول',icon:'calendar-days'},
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
    '<nav class="nav-group" aria-label="أقسام الموقع">'+nav.map(n=>link(n)).join('')+
      '<button type="button" class="nav-link" data-open-notices aria-haspopup="dialog">'+icon('bell')+'<span>الإشعارات</span><span class="count notice-count" data-notice-count hidden></span></button></nav>'+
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
    '<button type="button" class="btn btn-ghost btn-icon notice-btn" data-open-notices aria-haspopup="dialog" aria-label="الإشعارات">'+icon('bell')+'<span class="notice-dot" data-notice-count hidden></span></button>'+
    '<button type="button" class="btn btn-ghost btn-icon" id="theme-toggle" aria-label="تبديل الوضع الداكن">'+icon(root.dataset.theme==='dark'?'sun':'moon')+'</button>'+
  '</header>';
  const bottomNav='<nav class="bottom-nav" aria-label="التنقل السريع">'+bottom.map(b=>'<a href="'+b.href+'" data-nav="'+b.key+'">'+icon(b.icon)+'<span>'+esc(b.label)+'</span></a>').join('')+'</nav>';
  const footer='<footer class="footer">مبادرة طلابية مستقلة وغير رسمية · حقوق المحاضرات لأصحابها، ونُشرت بإذنهم.<br>إعداد وتطوير المنصة: <b>عباس الموسوي</b> · <a href="https://www.instagram.com/wm3h/" target="_blank" rel="noopener noreferrer" class="ltr">@WM3H</a> · الإصدار '+VERSION+'</footer>';
  d.body.insertAdjacentHTML('afterbegin','<a class="skip-link" href="#content">تخطَّ إلى المحتوى</a>');
  const app=d.querySelector('.app');
  app.insertAdjacentHTML('afterbegin',sidebar);
  main.insertAdjacentHTML('afterbegin',topbar);
  main.insertAdjacentHTML('beforeend',footer);
  app.insertAdjacentHTML('afterend','<div class="scrim" data-close-menu></div>'+bottomNav+
    '<dialog class="notices" id="notices" aria-labelledby="notices-title"><div class="notices-head"><h2 id="notices-title">'+icon('bell')+'الإشعارات</h2><button type="button" class="btn btn-ghost btn-icon" data-close-notices aria-label="إغلاق الإشعارات">'+icon('x')+'</button></div><div class="notices-body" id="notices-body"></div></dialog>');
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


/* ---------- الجدول الأسبوعي (يعمل إذا حُمّل schedule.js) ---------- */
const DAY_NAMES={6:'السبت',0:'الأحد',1:'الاثنين',2:'الثلاثاء',3:'الأربعاء',4:'الخميس',5:'الجمعة'};
const toMin=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
function clock(t){const [h,m]=t.split(':').map(Number);return ((h+11)%12+1)+':'+String(m).padStart(2,'0')}
const period=t=>toMin(t)<720?'ص':'م';
function timeRange(a,b){return period(a)===period(b)?clock(a)+' – '+clock(b)+' '+period(a):clock(a)+' '+period(a)+' – '+clock(b)+' '+period(b)}
/* الوقت الحالي بتوقيت بغداد مهما كانت منطقة الجهاز. */
function nowBaghdad(){
  try{
    const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Baghdad',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
    const get=t=>parts.find(p=>p.type===t).value;
    return {day:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(get('weekday')),min:(+get('hour'))*60+(+get('minute'))};
  }catch{const d=new Date();return {day:d.getDay(),min:d.getHours()*60+d.getMinutes()}}
}
function scheduleStatus(){
  if(typeof schedule==='undefined')return null;
  const now=nowBaghdad();
  const sorted=schedule.slice().sort((a,b)=>toMin(a.start)-toMin(b.start));
  const today=sorted.filter(s=>s.day===now.day);
  const current=today.find(s=>toMin(s.start)<=now.min&&now.min<toMin(s.end))||null;
  let next=null,nextOffset=0;
  for(let off=0;off<8&&!next;off++){
    const day=(now.day+off)%7;
    next=sorted.find(s=>s.day===day&&(off>0||toMin(s.start)>now.min))||null;
    if(next)nextOffset=off;
  }
  return {now,today,current,next,nextOffset,dayName:DAY_NAMES[now.day]};
}
function untilText(mins){
  if(mins<60)return 'بعد '+mins+' دقيقة';
  const h=Math.floor(mins/60),m=mins%60;
  return 'بعد '+(h===1?'ساعة':h===2?'ساعتين':h+' ساعات')+(m?' و'+m+' دقيقة':'');
}

function sessionCard(x,state){
  const linked=subjectsList.some(su=>su.id===x.subject);
  const tag=linked?'a':'div';
  const tagLabel=state==='now'?'<span class="badge badge-accent tag">الآن</span>':state==='next'?'<span class="badge tag">التالية</span>':'';
  return '<'+tag+' class="session'+(state==='past'?' is-past':state==='now'?' is-now':'')+'" data-subject="'+esc(x.subject)+'"'+(linked?' href="./?subject='+esc(x.subject)+'"':'')+'>'+tagLabel+
    '<span class="time">'+timeRange(x.start,x.end)+'</span><span class="name">'+esc(x.name)+'</span><span class="en">'+esc(x.en)+'</span>'+
    '<span class="info"><span>'+icon('graduation-cap')+' <span class="ltr">'+esc(x.teacher)+'</span></span><span>'+icon(x.type==='Lab'?'flask-conical':'house')+' '+(x.type==='Lab'?'مختبر':'قاعة')+' <span class="ltr">'+esc(x.room)+'</span></span></span></'+tag+'>';
}


/* ---------- الإشعارات ----------
 * المصدر: announcements.json في جذر الموقع (يُجلب من الشبكة أولاً، ويُقرأ من النسخة المحفوظة دون اتصال).
 * كل إعلان: id فريد، date (YYYY-MM-DD)، type (quiz|exam|lecture|info)، title، body، و due (موعد ISO اختياري)، و link (اختياري).
 */
const NOTICE_TYPES={quiz:{icon:'clipboard-check',label:'كويز'},exam:{icon:'calendar-clock',label:'امتحان'},lecture:{icon:'file-plus',label:'محاضرة جديدة'},info:{icon:'megaphone',label:'إعلان'}};
const MONTHS=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
const SEEN_KEY='caSeenNotices', UNREAD_DAYS=21;
let notices=[], noticesReady=false;
function baghdadParts(date){
  try{
    const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Baghdad',year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);
    const g=t=>p.find(x=>x.type===t).value;
    return {y:+g('year'),m:+g('month'),d:+g('day'),wd:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(g('weekday')),h:+g('hour'),min:+g('minute')};
  }catch{return {y:date.getFullYear(),m:date.getMonth()+1,d:date.getDate(),wd:date.getDay(),h:date.getHours(),min:date.getMinutes()}}
}
const dayNumber=p=>Math.round(Date.UTC(p.y,p.m-1,p.d)/864e5);
function dateText(iso,withTime){
  const t=Date.parse(iso);if(isNaN(t))return '';
  const p=baghdadParts(new Date(t));
  let s=DAY_NAMES[p.wd]+' '+p.d+' '+MONTHS[p.m-1];
  if(withTime)s+='، '+clock(String(p.h).padStart(2,'0')+':'+String(p.min).padStart(2,'0'))+' '+(p.h<12?'ص':'م');
  return s;
}
function countdown(iso){
  const t=Date.parse(iso);if(isNaN(t))return '';
  if(t<Date.now())return 'انتهى';
  const n=dayNumber(baghdadParts(new Date(t)))-dayNumber(baghdadParts(new Date()));
  return n<=0?'اليوم':n===1?'غداً':n===2?'بعد يومين':n<=10?'بعد '+n+' أيام':'بعد '+n+' يوماً';
}
function seenSet(){return new Set(store.get(SEEN_KEY,[]))}
function isUnread(n,seen){return !seen.has(n.id)&&Date.now()-Date.parse(n.date)<UNREAD_DAYS*864e5}
function upcoming(){return notices.filter(n=>n.due&&Date.parse(n.due)>Date.now()-3*36e5).sort((a,b)=>Date.parse(a.due)-Date.parse(b.due))}
function updateNoticeBadges(){
  const seen=seenSet(), c=notices.filter(n=>isUnread(n,seen)).length;
  d.querySelectorAll('[data-notice-count]').forEach(el=>{el.hidden=!c;if(el.classList.contains('notice-count'))el.textContent=c>9?'9+':String(c)});
  d.querySelectorAll('.notice-btn').forEach(b=>b.setAttribute('aria-label',c?'الإشعارات، '+c+' غير مقروءة':'الإشعارات'));
}
function noticeItem(n,unread){
  const t=NOTICE_TYPES[n.type]||NOTICE_TYPES.info;
  const when=n.due?'<span class="notice-when">'+icon('calendar-clock')+'<span>'+esc(dateText(n.due,true))+'</span><span class="badge badge-accent">'+esc(countdown(n.due))+'</span></span>':'';
  const body='<span class="notice-icon">'+icon(t.icon)+'</span><span class="notice-main"><span class="notice-meta"><span class="badge">'+esc(t.label)+'</span><span>'+esc(dateText(n.date))+'</span>'+(unread?'<span class="notice-new">جديد</span>':'')+'</span>'+
    '<strong>'+esc(n.title)+'</strong>'+(n.body?'<span class="notice-text">'+esc(n.body)+'</span>':'')+when+'</span>'+(n.link?icon('chevron-left','chev'):'');
  const safe=n.link&&/^(\.\/|[a-z0-9-]+\.html)/i.test(n.link);
  return safe?'<a class="notice'+(unread?' is-unread':'')+'" href="'+esc(n.link)+'">'+body+'</a>':'<div class="notice'+(unread?' is-unread':'')+'">'+body+'</div>';
}
function renderNotices(){
  const box=d.getElementById('notices-body');if(!box)return;
  if(!noticesReady){box.innerHTML='<p class="muted">جارٍ التحميل…</p>';return}
  const seen=seenSet(), up=upcoming();
  const all=notices.slice().sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  box.innerHTML='<div id="push-slot"></div>'+(up.length?'<h3>المواعيد القادمة</h3><div class="notice-list">'+up.map(n=>noticeItem(n,false)).join('')+'</div>':'')+
    '<h3>كل الإعلانات</h3>'+(all.length?'<div class="notice-list">'+all.map(n=>noticeItem(n,isUnread(n,seen))).join('')+'</div>':'<p class="muted">ماكو إعلانات حالياً.</p>');
  refreshPushCards();
}
/* ---------- إشعارات الموبايل (Web Push) ---------- */
const pushSupported='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let pushKeyPromise=null;
function pushKey(){
  if(!pushKeyPromise)pushKeyPromise=fetch('api/push/key',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>j&&j.publicKey||null).catch(()=>null);
  return pushKeyPromise;
}
const b64uBytes=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const r=atob(s);return Uint8Array.from(r,c=>c.charCodeAt(0))};
const bytesB64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function swReady(){return Promise.race([navigator.serviceWorker.ready,new Promise((_,rej)=>setTimeout(()=>rej(Error('sw-timeout')),8000))])}
async function pushState(){
  if(isIOS&&!standalone&&!pushSupported)return 'ios-install';
  if(!pushSupported)return isIOS?'ios-install':'unsupported';
  const key=await pushKey();
  if(!key)return 'unavailable';
  if(Notification.permission==='denied')return 'denied';
  try{
    const reg=await swReady();
    const sub=await reg.pushManager.getSubscription();
    if(!sub)return 'off';
    const k=sub.options&&sub.options.applicationServerKey;
    if(k&&bytesB64u(k)!==key){await sub.unsubscribe().catch(()=>{});return 'off'}
    return Notification.permission==='granted'?'on':'off';
  }catch{return 'unsupported'}
}
async function postJSON(url,data){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
async function enablePush(){
  const perm=await Notification.requestPermission();
  if(perm!=='granted')throw Error(perm==='denied'?'denied':'dismissed');
  const key=await pushKey();if(!key)throw Error('unavailable');
  const reg=await swReady();
  const sub=(await reg.pushManager.getSubscription())||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uBytes(key)});
  await postJSON('api/push/subscribe',sub.toJSON());
  store.set('caPushSync',Date.now());
}
async function disablePush(){
  const reg=await swReady();const sub=await reg.pushManager.getSubscription();
  if(sub){await postJSON('api/push/unsubscribe',{endpoint:sub.endpoint}).catch(()=>{});await sub.unsubscribe()}
}
/* نعيد تسجيل الاشتراك مرة كل أسبوع حتى يبقى الخادم محدّثاً. */
async function syncPush(){
  try{
    if(!pushSupported||Notification.permission!=='granted')return;
    if(Date.now()-store.get('caPushSync',0)<7*864e5)return;
    if(await pushState()!=='on')return;
    const sub=await (await swReady()).pushManager.getSubscription();
    if(sub){await postJSON('api/push/subscribe',sub.toJSON());store.set('caPushSync',Date.now())}
  }catch{}
}
const PUSH_TEXT={
  off:['خلي الإشعارات توصلك','فعّلها حتى يوصلك إشعار على جهازك بالكويزات والمحاضرات الجديدة، حتى لو الموقع مسدود.'],
  on:['الإشعارات مفعّلة على هذا الجهاز','راح يوصلك إشعار بكل إعلان جديد.'],
  denied:['الإشعارات محظورة','حظرت الإشعارات لهذا الموقع من قبل. فعّلها من إعدادات الموقع بالمتصفح (رمز القفل جنب الرابط)، وبعدين ارجع هنا.'],
  'ios-install':['على الآيفون: ضيف الموقع للشاشة الرئيسية','افتح الموقع بسفاري، اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية». افتح الموقع من الأيقونة الجديدة وفعّل الإشعارات من هنا (يحتاج iOS 16.4 أو أحدث).'],
  unsupported:['متصفحك ما يدعم الإشعارات','جرّب Chrome أو Edge أو Firefox، أو ثبّت الموقع على جهازك.']
};
function pushCardHTML(state,compact){
  const t=PUSH_TEXT[state];if(!t)return '';
  const btn=state==='off'?'<button type="button" class="btn btn-primary btn-sm" data-push="on">'+icon('bell-ring')+'فعّل الإشعارات</button>':state==='on'?'<button type="button" class="btn btn-ghost btn-sm" data-push="off">'+icon('bell-off')+'إيقاف</button>':'';
  const later=compact?'<button type="button" class="btn btn-ghost btn-sm" data-push="later">لاحقاً</button>':'';
  return '<div class="push-card'+(state==='on'?' is-on':'')+'" data-push-card><span class="push-icon">'+icon(state==='on'?'bell-ring':state==='off'?'bell':'info')+'</span><div class="push-main"><strong>'+esc(t[0])+'</strong><p>'+esc(t[1])+'</p>'+(btn||later?'<div class="push-actions">'+btn+later+'</div>':'')+'<p class="push-msg" role="status"></p></div></div>';
}
async function refreshPushCards(){
  const st=await pushState();
  const slot=d.getElementById('push-slot');if(slot)slot.innerHTML=st==='unavailable'?'':pushCardHTML(st,false);
  const home=d.getElementById('home-push');
  if(home){const show=(st==='off'||st==='ios-install')&&!store.get('caPushLater',0);home.innerHTML=show?pushCardHTML(st,true):''}
}
function bindPush(){
  d.addEventListener('click',async e=>{
    const b=e.target.closest('[data-push]');if(!b)return;
    const card=b.closest('[data-push-card]'), msg=card&&card.querySelector('.push-msg');
    if(b.dataset.push==='later'){store.set('caPushLater',Date.now());card.remove();return}
    b.disabled=true;if(msg)msg.textContent='لحظة…';
    try{
      if(b.dataset.push==='on'){await enablePush();toast('تم تفعيل الإشعارات على هذا الجهاز.')}
      else{await disablePush();toast('تم إيقاف الإشعارات على هذا الجهاز.')}
    }catch(err){
      const m=String(err&&err.message||'');
      if(msg)msg.textContent=m==='denied'?'رفضت الإذن. تگدر تفعّله من إعدادات الموقع بالمتصفح.':m==='dismissed'?'ما انطى الإذن. جرّب مرة ثانية.':'صار خطأ. تأكد من الاتصال وجرّب مرة ثانية.';
      b.disabled=false;return;
    }
    refreshPushCards();
  });
  if(pushSupported)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='ca:notice')loadNotices()});
}
/* بطاقات الرئيسية: المواعيد القادمة وتفعيل الإشعارات (home.js يضع الحاويات). */
function fillHomeAlerts(){
  const box=d.getElementById('home-upcoming');
  if(box&&noticesReady){
    const up=upcoming().slice(0,3);
    box.innerHTML=up.length?'<section class="card upcoming-card"><div class="card-title"><span class="subject-tile">'+icon('calendar-clock')+'</span><h2>المواعيد القادمة</h2><button type="button" class="btn btn-ghost btn-sm" data-open-notices>كل الإشعارات</button></div><div class="notice-list">'+up.map(n=>noticeItem(n,false)).join('')+'</div></section>':'';
  }
  if(d.getElementById('home-push'))refreshPushCards();
}

function openNotices(){
  const dlg=d.getElementById('notices');if(!dlg)return;
  setMenu(false);
  renderNotices();
  if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');
  if(noticesReady){store.set(SEEN_KEY,[...new Set([...seenSet(),...notices.map(n=>n.id)])].slice(-200));updateNoticeBadges()}
}
function bindNotices(){
  d.addEventListener('click',e=>{
    if(e.target.closest('[data-open-notices]')){e.preventDefault();openNotices();return}
    const dlg=d.getElementById('notices');
    if(dlg&&(e.target.closest('[data-close-notices]')||e.target===dlg))dlg.close?.();
  });
}
async function fetchItems(url){
  try{const r=await fetch(url,{cache:'no-cache'});if(!r.ok)return [];const j=await r.json();return Array.isArray(j.items)?j.items:[]}catch{return []}
}
async function loadNotices(){
  const [local,remote]=await Promise.all([fetchItems('announcements.json'),fetchItems('api/announcements')]);
  const byId=new Map();
  for(const n of [...local,...remote])if(n&&n.id&&n.title&&!isNaN(Date.parse(n.date)))byId.set(String(n.id),n);
  notices=[...byId.values()];
  noticesReady=true;updateNoticeBadges();
  if(d.getElementById('notices')?.open)renderNotices();
  fillHomeAlerts();
  d.dispatchEvent(new CustomEvent('ca:notices',{detail:notices}));
}
const noticeApi={get ready(){return noticesReady},get list(){return notices},upcoming,dateText,countdown,open:openNotices,fillHome:fillHomeAlerts,reload:loadNotices};

window.CA={notices:noticeApi,esc,store,icon,setActive,toast,cachedPdfs,savePdf,removePdf,setMenu,DAY_NAMES,toMin,timeRange,nowBaghdad,scheduleStatus,untilText,sessionCard};

renderShell();bindMenu();bindTheme();applyTheme();bindNotices();bindPush();loadNotices();registerSW();setTimeout(syncPush,4000);
if(page&&page!=='home')setActive(page);
})();
