/*
 * Service Worker — يجعل الموقع يعمل دون إنترنت.
 * عند تعديل أي ملف في الموقع: غيّر VERSION هنا وغيّر ?v= في روابط الصفحات حتى يحصل الطلاب على النسخة الجديدة.
 */
const VERSION='ca-0.8.1';
const SHELL_CACHE=VERSION+'-shell';
const RUNTIME_CACHE=VERSION+'-runtime';
const PDF_CACHE='ca-pdfs';
const V='?v=081';
const PAGES=['./','study.html','schedule.html','reader.html','math-limits.html'];
const ASSETS=[
  'assets/site.css'+V,'assets/theme-init.js'+V,'assets/icons.js'+V,'assets/site.js'+V,'assets/home.js'+V,'assets/study.js'+V,'assets/reader.js'+V,'assets/review.js'+V,'assets/schedule-page.js'+V,
  'library.js'+V,'lessons.js'+V,'practice.js'+V,'schedule.js'+V,
  'assets/notes.js'+V,
  /* شروحات المحاضرات (notes/*.md) حتى تُقرأ دون إنترنت */
  'notes/c1.md'+V,'notes/c2.md'+V,'notes/c3.md'+V,'notes/l1.md'+V,'notes/l1b.md'+V,'notes/l2.md'+V,'notes/l3.md'+V,'notes/l4.md'+V,'notes/m1.md'+V,'notes/m2.md'+V,'notes/m3.md'+V,'notes/p1.md'+V,'notes/p2.md'+V,'notes/p3.md'+V,'notes/p4.md'+V,'notes/p5.md'+V,'notes/s1.md'+V,'notes/s2.md'+V,
  'assets/fonts/plex-arabic-arabic-400.woff2','assets/fonts/plex-arabic-arabic-500.woff2','assets/fonts/plex-arabic-arabic-700.woff2',
  'assets/fonts/plex-arabic-latin-400.woff2','assets/fonts/plex-arabic-latin-500.woff2','assets/fonts/plex-arabic-latin-700.woff2',
  'assets/icons/icon.svg','assets/icons/icon-192.png','manifest.webmanifest',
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
