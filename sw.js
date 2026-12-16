/*
 * Service Worker — يجعل الموقع يعمل دون إنترنت.
 * عند تعديل أي ملف في الموقع: غيّر VERSION هنا وغيّر ?v= في روابط الصفحات حتى يحصل الطلاب على النسخة الجديدة.
 */
const VERSION='ca-0.9.0';
const SHELL_CACHE=VERSION+'-shell';
const RUNTIME_CACHE=VERSION+'-runtime';
const PDF_CACHE='ca-pdfs';
const V='?v=090';
const PAGES=['./','study.html','schedule.html','reader.html','math-limits.html'];
const ASSETS=[
  'assets/site.css'+V,'assets/theme-init.js'+V,'assets/icons.js'+V,'assets/site.js'+V,'assets/home.js'+V,'assets/study.js'+V,'assets/reader.js'+V,'assets/review.js'+V,'assets/schedule-page.js'+V,
  'library.js'+V,'lessons.js'+V,'practice.js'+V,'schedule.js'+V,
  'assets/notes.js'+V,
  /* شروحات المحاضرات (notes/*.md) حتى تُقرأ دون إنترنت */
  'notes/c1.md'+V,'notes/c2.md'+V,'notes/c3.md'+V,'notes/l1.md'+V,'notes/l1b.md'+V,'notes/l2.md'+V,'notes/l3.md'+V,'notes/l4.md'+V,'notes/m1.md'+V,'notes/m2.md'+V,'notes/m3.md'+V,'notes/p1.md'+V,'notes/p2.md'+V,'notes/p3.md'+V,'notes/p4.md'+V,'notes/p5.md'+V,'notes/s1.md'+V,'notes/s2.md'+V,
  'assets/fonts/plex-arabic-arabic-400.woff2','assets/fonts/plex-arabic-arabic-500.woff2','assets/fonts/plex-arabic-arabic-700.woff2',
  'assets/fonts/plex-arabic-latin-400.woff2','assets/fonts/plex-arabic-latin-500.woff2','assets/fonts/plex-arabic-latin-700.woff2',
  'assets/icons/icon.svg','assets/icons/icon-192.png','assets/icons/badge-96.png','manifest.webmanifest',
  'vendor/pdfjs/pdf.min.mjs','vendor/pdfjs/pdf.worker.min.mjs'
];
const scope=self.registration.scope;
/* مفتاح موحّد للصفحات: study.html و study و study?tab=x كلها صفحة واحدة. */
function pageKey(url){
  const u=new URL(url,scope);
  let p=u.pathname.slice(new URL(scope).pathname.length).replace(/\.html$/,'');
  if(p===''||p==='index')p='';
  return scope+p;
}
async function cleanCopy(res){
  /* نزيل علامة التحويل (redirect) لأن المتصفح يرفض استخدام رد محوَّل لطلب تنقّل. */
  return res.redirected?new Response(await res.blob(),{status:res.status,statusText:res.statusText,headers:res.headers}):res;
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(SHELL_CACHE);
    await Promise.all(PAGES.map(async p=>{try{const r=await fetch(new Request(p,{cache:'reload'}));if(r.ok)await cache.put(pageKey(p),await cleanCopy(r))}catch{}}));
    await Promise.all(ASSETS.map(async a=>{try{const r=await fetch(new Request(a,{cache:'reload'}));if(r.ok)await cache.put(new URL(a,scope).href,await cleanCopy(r))}catch{}}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const k of await caches.keys())if(k!==SHELL_CACHE&&k!==RUNTIME_CACHE&&k!==PDF_CACHE)await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==location.origin)return;
  if(req.mode==='navigate'){event.respondWith(navigate(req));return}
  if(/\/lectures\/[^/]+\.pdf$/.test(url.pathname)){if(!req.headers.has('range'))event.respondWith(pdf(req));return}
  /* الإعلانات تتغير باستمرار: من الشبكة أولاً، والنسخة المحفوظة دون اتصال فقط. */
  if(url.pathname.endsWith('/announcements.json')||url.pathname.includes('/api/announcements')){event.respondWith(fresh(req));return}
  if(url.pathname.includes('/api/'))return;
  event.respondWith(asset(req,event));
});
async function navigate(req){
  const cache=await caches.open(SHELL_CACHE);
  try{
    const res=await fetch(req);
    if(res.ok&&res.type==='basic'&&!res.redirected&&PAGES.some(p=>pageKey(p)===pageKey(req.url)))cache.put(pageKey(req.url),res.clone());
    return res;
  }catch{
    return (await cache.match(pageKey(req.url)))||(await cache.match(pageKey('./')))||new Response('<!doctype html><meta charset="utf-8"><title>غير متصل</title><p dir="rtl" style="font-family:sans-serif;padding:2em">أنت غير متصل بالإنترنت وهذه الصفحة غير محفوظة بعد.</p>',{headers:{'Content-Type':'text/html; charset=utf-8'}});
  }
}
async function pdf(req){
  const cache=await caches.open(PDF_CACHE);
  const hit=await cache.match(req.url);
  if(hit)return hit;
  const res=await fetch(req);
  if(res.ok&&res.status===200)cache.put(req.url,res.clone());
  return res;
}
async function fresh(req){
  const runtime=await caches.open(RUNTIME_CACHE);
  const key=req.url.split('?')[0];
  try{
    const res=await fetch(req,{cache:'no-store'});
    if(res.ok&&res.type==='basic')runtime.put(key,res.clone());
    return res;
  }catch{
    return (await runtime.match(key))||new Response('{"items":[]}',{headers:{'Content-Type':'application/json'}});
  }
}
async function asset(req,event){
  const shell=await caches.open(SHELL_CACHE);
  const hit=await shell.match(req.url);
  if(hit)return hit;
  const runtime=await caches.open(RUNTIME_CACHE);
  const cached=await runtime.match(req.url);
  const network=fetch(req).then(res=>{if(res.ok&&res.status===200&&res.type==='basic')runtime.put(req.url,res.clone());return res});
  if(cached){event.waitUntil(network.catch(()=>{}));return cached}
  return network;
}

/* ---------- إشعارات الموبايل ----------
 * الخادم (functions/api) يرسل الإعلان مشفّراً، والمتصفح يفك تشفيره ويسلّمه هنا كـ JSON:
 * {id,type,title,body,link,due}. إذا وصل بدون محتوى نعرض آخر إعلان من الخادم.
 */
self.addEventListener('push',event=>{
  event.waitUntil((async()=>{
    let n=null;
    try{n=event.data?event.data.json():null}catch{n=event.data?{title:'Cyber Academy',body:event.data.text()}:null}
    if(!n){
      try{const r=await fetch(new URL('api/announcements',scope),{cache:'no-store'});const j=await r.json();n=(j.items||[])[0]||null}catch{}
    }
    n=n||{title:'Cyber Academy',body:'إعلان جديد بالموقع'};
    await self.registration.showNotification(n.title||'Cyber Academy',{
      body:n.body||'',
      icon:new URL('assets/icons/icon-192.png',scope).href,
      badge:new URL('assets/icons/badge-96.png',scope).href,
      lang:'ar',dir:'rtl',
      tag:n.id||'ca-notice',
      renotify:true,
      data:{url:n.link||'./',id:n.id||null}
    });
    for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage({type:'ca:notice',id:n.id||null});
  })());
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=new URL((event.notification.data&&event.notification.data.url)||'./',scope);
  if(target.origin!==location.origin)return;
  event.waitUntil((async()=>{
    const wins=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const w of wins){
      if(w.url.startsWith(scope)&&'focus' in w){
        try{if('navigate' in w)await w.navigate(target.href)}catch{}
        return w.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});
/* إذا جدّد المتصفح الاشتراك تلقائياً نسجّل الاشتراك الجديد في الخادم. */
self.addEventListener('pushsubscriptionchange',event=>{
  event.waitUntil((async()=>{
    try{
      const old=event.oldSubscription;
      if(old)await fetch(new URL('api/push/unsubscribe',scope),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:old.endpoint})});
      let sub=event.newSubscription;
      if(!sub&&old&&old.options)sub=await self.registration.pushManager.subscribe(old.options);
      if(sub)await fetch(new URL('api/push/subscribe',scope),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sub)});
    }catch{}
  })());
});
