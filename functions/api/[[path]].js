/*
 * واجهة الإشعارات — Cloudflare Pages Functions (كل مسارات /api/*).
 *
 * إعداد مرة واحدة في لوحة Cloudflare (مشروع Pages ← Settings):
 *   1) Bindings ← Add ← KV namespace: الاسم CA_KV، واختر مساحة KV (للإنتاج والمعاينة).
 *   2) Variables and Secrets ← Add ← Secret: الاسم ADMIN_KEY، والقيمة كلمة مرور صفحة النشر (10 أحرف أو أكثر).
 *   3) أعد النشر (Deployments ← Retry deployment) حتى تُطبَّق الإعدادات.
 * بدون هذا الإعداد يعمل الموقع كما هو، وتُخفى أزرار إشعارات الموبايل تلقائياً.
 *
 * المسارات:
 *   GET  /api/announcements      الإعلانات المنشورة من صفحة الإدارة (admin.html)
 *   GET  /api/push/key           المفتاح العام VAPID (يُولَّد ويُحفظ في KV أول مرة)
 *   POST /api/push/subscribe     تسجيل جهاز: اشتراك PushSubscription بصيغة JSON
 *   POST /api/push/unsubscribe   إلغاء تسجيل جهاز: {endpoint}
 *   POST /api/admin/check        فحص كلمة المرور + عدد الأجهزة المشتركة     (ترويسة X-Admin-Key)
 *   POST /api/admin/publish      نشر إعلان: {type,title,body,link,due}      (ترويسة X-Admin-Key)
 *   POST /api/admin/send         إرسال إشعار إعلان لدفعة أجهزة: {id,offset} (ترويسة X-Admin-Key)
 *   POST /api/admin/delete       حذف إعلان: {id}                             (ترويسة X-Admin-Key)
 *
 * الإشعار يُرسل مشفّراً (RFC 8291, aes128gcm) وموقّعاً بـ VAPID (RFC 8292) بدون أي مكتبة خارجية.
 * الخطة المجانية تسمح بـ 50 طلباً خارجياً لكل استدعاء، لذلك يُرسل الإشعار على دفعات من 40 جهازاً
 * وصفحة الإدارة تطلب الدفعة التالية حتى تنتهي.
 */
const enc=new TextEncoder();
const BATCH=40, MAX_ANN=60, SUBJECT='https://cyber-academy-br3.pages.dev/';
const TYPES=['info','quiz','exam','lecture'];
const PUSH_HOSTS=/^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|android\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//i;

function json(data,status=200){
  return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'}});
}
const fail=(status,error)=>json({ok:false,error},status);
const b64u={
  enc(buf){const b=new Uint8Array(buf);let s='';for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  dec(str){str=String(str).replace(/-/g,'+').replace(/_/g,'/');while(str.length%4)str+='=';const s=atob(str);const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b}
};
function concat(...parts){const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let o=0;for(const p of parts){out.set(p,o);o+=p.length}return out}
async function sha256hex(text){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(text)));return [...h].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function readJson(request,max=4096){
  const text=await request.text();
  if(text.length>max)throw Object.assign(Error('too-large'),{status:413});
  try{return JSON.parse(text||'{}')}catch{throw Object.assign(Error('bad-json'),{status:400})}
}
function baghdadDate(d=new Date()){
  const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Baghdad',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
  return p; // YYYY-MM-DD
}

/* ---------- VAPID ---------- */
async function vapidKeys(env){
  const saved=await env.CA_KV.get('vapid',{type:'json'});
  if(saved&&saved.publicKey&&saved.privateJwk)return saved;
  const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const keys={publicKey:b64u.enc(await crypto.subtle.exportKey('raw',kp.publicKey)),privateJwk:await crypto.subtle.exportKey('jwk',kp.privateKey),created:new Date().toISOString()};
  await env.CA_KV.put('vapid',JSON.stringify(keys));
  return keys;
}
async function vapidHeader(endpoint,keys){
  const head=b64u.enc(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'})));
  const body=b64u.enc(enc.encode(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+12*3600,sub:SUBJECT})));
  const {key_ops,ext,...jwk}=keys.privateJwk;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(head+'.'+body));
  return 'vapid t='+head+'.'+body+'.'+b64u.enc(sig)+', k='+keys.publicKey;
}

/* ---------- تشفير محتوى الإشعار (RFC 8291) ---------- */
async function hkdf(salt,ikm,info,length){
  const key=await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},key,length*8));
}
async function encryptPayload(p256dh,authSecret,plaintext){
  const uaPublic=b64u.dec(p256dh), auth=b64u.dec(authSecret);
  const local=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const asPublic=new Uint8Array(await crypto.subtle.exportKey('raw',local.publicKey));
  const uaKey=await crypto.subtle.importKey('raw',uaPublic,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:uaKey},local.privateKey,256));
  const ikm=await hkdf(auth,shared,concat(enc.encode('WebPush: info\0'),uaPublic,asPublic),32);
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const cek=await hkdf(salt,ikm,enc.encode('Content-Encoding: aes128gcm\0'),16);
  const nonce=await hkdf(salt,ikm,enc.encode('Content-Encoding: nonce\0'),12);
  const aes=await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']);
  const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce},aes,concat(plaintext,new Uint8Array([2]))));
  return concat(salt,new Uint8Array([0,0,16,0]),new Uint8Array([asPublic.length]),asPublic,cipher);
}
async function sendPush(sub,payload,keys){
  const body=await encryptPayload(sub.p,sub.a,enc.encode(JSON.stringify(payload)));
  const res=await fetch(sub.e,{method:'POST',headers:{'Authorization':await vapidHeader(sub.e,keys),'TTL':'172800','Urgency':'high','Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream'},body});
  return res.status;
}

/* ---------- الاشتراكات ---------- */
function cleanSubscription(s){
  const e=s&&typeof s.endpoint==='string'?s.endpoint:'';
  const p=s&&s.keys&&typeof s.keys.p256dh==='string'?s.keys.p256dh:'';
  const a=s&&s.keys&&typeof s.keys.auth==='string'?s.keys.auth:'';
  if(e.length>800||!PUSH_HOSTS.test(e))return null;
  if(!/^[A-Za-z0-9_-]{80,100}$/.test(p)||!/^[A-Za-z0-9_-]{16,32}$/.test(a))return null;
  try{if(b64u.dec(p).length!==65||b64u.dec(a).length!==16)return null}catch{return null}
  return {e,p,a};
}
const subKey=async endpoint=>'sub:'+(await sha256hex(endpoint)).slice(0,40);
async function listSubs(env){
  const out=[];let cursor;
  do{
    const page=await env.CA_KV.list({prefix:'sub:',cursor});
    for(const k of page.keys){const m=k.metadata;if(m&&m.e)out.push({key:k.name,...m})}
    cursor=page.list_complete?null:page.cursor;
  }while(cursor);
  return out.sort((x,y)=>x.key<y.key?-1:1);
}

/* ---------- الإعلانات ---------- */
async function getAnnouncements(env){const a=await env.CA_KV.get('ann',{type:'json'});return Array.isArray(a)?a:[]}
function cleanAnnouncement(x){
  const s=(v,n)=>String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').trim().slice(0,n);
  const type=TYPES.includes(x.type)?x.type:'info';
  const title=s(x.title,120), body=s(x.body,600);
  let link=s(x.link,200);if(link&&!/^(\.\/(\?[a-z0-9=&_-]*)?|[a-z0-9-]+\.html(\?[a-z0-9=&_.-]*)?)$/i.test(link))link='';
  let due=null;if(x.due){const t=Date.parse(x.due);if(!isNaN(t))due=new Date(t).toISOString()}
  if(!title)return null;
  return {type,title,body,link,due};
}

/* ---------- صلاحية الإدارة ---------- */
async function isAdmin(request,env){
  const ip=request.headers.get('CF-Connecting-IP')||'0';
  const failKey='fail:'+(await sha256hex(ip)).slice(0,24);
  const fails=Number(await env.CA_KV.get(failKey))||0;
  if(fails>=8)return {ok:false,status:429};
  const given=request.headers.get('X-Admin-Key')||'';
  const [a,b]=await Promise.all([crypto.subtle.digest('SHA-256',enc.encode(given)),crypto.subtle.digest('SHA-256',enc.encode(env.ADMIN_KEY))]);
  const x=new Uint8Array(a), y=new Uint8Array(b);let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];
  if(diff===0&&given.length)return {ok:true};
  await env.CA_KV.put(failKey,String(fails+1),{expirationTtl:900});
  return {ok:false,status:401};
}

/* ---------- التوجيه ---------- */
export async function onRequest(context){
  const {request,env}=context;
  const url=new URL(request.url);
  const path=url.pathname.replace(/\/+$/,'');
  const method=request.method;
  try{
    if(!env.CA_KV){
      if(path==='/api/announcements'&&method==='GET')return json({ok:true,configured:false,items:[]});
      /* قبل الإعداد: رد عادي (مو خطأ) حتى ما تطلع أخطاء بمتصفح الطلاب، والموقع يخفي زر الإشعارات. */
      if(path==='/api/push/key'&&method==='GET')return json({ok:true,configured:false,publicKey:null});
      return fail(503,'not-configured');
    }
    if(path==='/api/announcements'&&method==='GET')return json({ok:true,configured:true,items:await getAnnouncements(env)});
    if(path==='/api/push/key'&&method==='GET'){const k=await vapidKeys(env);return json({ok:true,publicKey:k.publicKey})}
    if(path==='/api/push/subscribe'&&method==='POST'){
      const sub=cleanSubscription(await readJson(request));
      if(!sub)return fail(400,'bad-subscription');
      const key=await subKey(sub.e);
      const old=await env.CA_KV.getWithMetadata(key);
      if(!(old.metadata&&old.metadata.e===sub.e&&old.metadata.p===sub.p&&old.metadata.a===sub.a))
        await env.CA_KV.put(key,'1',{metadata:{...sub,t:Date.now()}});
      return json({ok:true});
    }
    if(path==='/api/push/unsubscribe'&&method==='POST'){
      const body=await readJson(request);
      if(typeof body.endpoint==='string'&&PUSH_HOSTS.test(body.endpoint))await env.CA_KV.delete(await subKey(body.endpoint));
      return json({ok:true});
    }
    if(path.startsWith('/api/admin/')){
      if(method!=='POST')return fail(405,'method');
      if(!env.ADMIN_KEY||String(env.ADMIN_KEY).length<10)return fail(503,'admin-not-configured');
      const auth=await isAdmin(request,env);
      if(!auth.ok)return fail(auth.status,auth.status===429?'too-many-attempts':'wrong-key');
      const body=await readJson(request);
      if(path==='/api/admin/check'){
        await vapidKeys(env);
        return json({ok:true,subscribers:(await listSubs(env)).length,announcements:(await getAnnouncements(env)).length});
      }
      if(path==='/api/admin/publish'){
        const a=cleanAnnouncement(body);
        if(!a)return fail(400,'title-required');
        const item={id:'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),date:baghdadDate(),...a};
        const list=[item,...(await getAnnouncements(env))].slice(0,MAX_ANN);
        await env.CA_KV.put('ann',JSON.stringify(list));
        return json({ok:true,item,subscribers:(await listSubs(env)).length});
      }
      if(path==='/api/admin/send'){
        const item=(await getAnnouncements(env)).find(x=>x.id===body.id);
        if(!item)return fail(404,'not-found');
        const offset=Math.max(0,Number(body.offset)|0);
        const subs=await listSubs(env), batch=subs.slice(offset,offset+BATCH);
        const keys=await vapidKeys(env);
        const payload={id:item.id,type:item.type,title:item.title,body:item.body,link:item.link||'./',due:item.due};
        let sent=0,gone=0,failed=0;
        await Promise.all(batch.map(async s=>{
          try{
            const st=await sendPush(s,payload,keys);
            if(st>=200&&st<300)sent++;
            else if(st===404||st===410){gone++;await env.CA_KV.delete(s.key)}
            else failed++;
          }catch{failed++}
        }));
        const next=offset+batch.length;
        return json({ok:true,sent,gone,failed,total:subs.length,next:next<subs.length?next-gone:null});
      }
      if(path==='/api/admin/delete'){
        const list=await getAnnouncements(env);
        const kept=list.filter(x=>x.id!==body.id);
        if(kept.length!==list.length)await env.CA_KV.put('ann',JSON.stringify(kept));
        return json({ok:true,removed:list.length-kept.length});
      }
    }
    return fail(404,'not-found');
  }catch(e){
    return fail(e&&e.status||500,e&&e.status?e.message:'server-error');
  }
}
