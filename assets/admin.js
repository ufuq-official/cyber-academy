/*
 * صفحة نشر الإعلانات (admin.html): تنشر إعلاناً في جرس الإشعارات وترسل إشعاراً للأجهزة المشتركة.
 * تتكلم مع functions/api/[[path]].js. كلمة المرور (ADMIN_KEY) تُضبط في إعدادات Cloudflare فقط.
 */
(function(){
'use strict';
const $=id=>document.getElementById(id), icon=window.caIcon;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TYPES={info:'إعلان',quiz:'كويز',exam:'امتحان',lecture:'محاضرة جديدة'};
const ERR={'wrong-key':'كلمة المرور غلط.','too-many-attempts':'محاولات كثيرة غلط. انتظر ربع ساعة وجرّب.','admin-not-configured':'ADMIN_KEY مو مضاف بإعدادات Cloudflare أو أقصر من 10 أحرف.','not-configured':'ربط CA_KV مو مضاف بإعدادات Cloudflare.','title-required':'اكتب عنوان الإعلان.'};
let key=sessionStorage.getItem('caAdminKey')||localStorage.getItem('caAdminKey')||'';

$('admin-mark').innerHTML=icon('shield-check');
$('pv-icon').innerHTML=icon('bell');

async function api(path,body){
  const r=await fetch('api/admin/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Key':key},body:JSON.stringify(body||{})});
  let j={};try{j=await r.json()}catch{}
  if(!r.ok||!j.ok)throw Object.assign(Error(j.error||('HTTP '+r.status)),{status:r.status});
  return j;
}
const errText=e=>ERR[e.message]||'صار خطأ ('+esc(e.message)+'). تأكد من الاتصال وجرّب مرة ثانية.';

function linkOptions(){
  const opts=[['','بدون (يفتح الإشعارات)'],['./','الصفحة الرئيسية'],['schedule.html','الجدول الأسبوعي']];
  (typeof subjects!=='undefined'?subjects:[]).forEach(s=>{
    opts.push(['./?subject='+s.id,'مادة: '+s.name]);
    (typeof library!=='undefined'?library:[]).filter(e=>e.subject===s.id).forEach(e=>opts.push(['./?lecture='+e.id,'— '+e.title]));
  });
  $('f-link').innerHTML=opts.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('');
}
function preview(){
  $('pv-title').textContent=$('f-title').value.trim()||'العنوان';
  $('pv-body').textContent=$('f-body').value.trim()||'التفاصيل';
}
async function loadList(){
  let items=[];
  try{const r=await fetch('api/announcements',{cache:'no-store'});items=(await r.json()).items||[]}catch{}
  $('list').innerHTML=items.length?items.map(n=>'<div class="notice"><span class="notice-main"><span class="notice-meta"><span class="badge">'+esc(TYPES[n.type]||'إعلان')+'</span><span>'+esc(n.date)+'</span>'+(n.due?'<span>· موعد: '+esc(new Date(n.due).toLocaleString('ar-IQ-u-nu-latn',{timeZone:'Asia/Baghdad',weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}))+'</span>':'')+'</span><strong>'+esc(n.title)+'</strong>'+(n.body?'<span class="notice-text">'+esc(n.body)+'</span>':'')+'</span><button type="button" class="btn btn-ghost btn-sm" data-del="'+esc(n.id)+'">حذف</button></div>').join(''):'<p class="muted">ما نشرت إعلانات من هنا بعد.</p>';
}
async function showPanel(){
  const j=await api('check');
  $('login-box').hidden=true;$('panel').hidden=false;
  $('stats').innerHTML='<span class="stat">'+icon('bell-ring')+'<b>'+j.subscribers+'</b> جهاز مشترك بالإشعارات</span><span class="stat">'+icon('megaphone')+'<b>'+j.announcements+'</b> إعلان منشور من هنا</span>';
  loadList();
}
async function sendAll(id,msg){
  let offset=0,sent=0,gone=0,failed=0,total=0,rounds=0;
  do{
    const j=await api('send',{id,offset});
    sent+=j.sent;gone+=j.gone;failed+=j.failed;total=j.total;offset=j.next;rounds++;
    msg.textContent='جارٍ الإرسال… وصل إلى '+sent+' جهاز';
  }while(offset!==null&&rounds<100);
  return {sent,gone,failed,total};
}

async function init(){
  linkOptions();
  let configured=false;
  try{const r=await fetch('api/announcements',{cache:'no-store'});const j=await r.json();configured=!!j.configured}catch{}
  if(!configured){
    $('setup-reason').textContent='الموقع ما لگى ربط CA_KV، فالإشعارات واقفة لحد ما تكمل هاي الخطوات:';
    $('setup-box').hidden=false;return;
  }
  if(key){try{await showPanel();return}catch(e){if(e.message==='admin-not-configured'){$('setup-reason').textContent=ERR[e.message];$('setup-box').hidden=false;return}key=''}}
  $('login-box').hidden=false;$('admin-key').focus();
}

$('login-form').addEventListener('submit',async e=>{
  e.preventDefault();
  key=$('admin-key').value;
  $('login-msg').textContent='لحظة…';
  try{
    await showPanel();
    (($('remember').checked)?localStorage:sessionStorage).setItem('caAdminKey',key);
    $('login-msg').textContent='';
  }catch(err){
    key='';$('login-msg').textContent=errText(err);
    if(err.message==='admin-not-configured'){$('setup-reason').textContent=ERR[err.message];$('setup-box').hidden=false}
  }
});
$('publish-form').addEventListener('input',preview);
$('publish-form').addEventListener('submit',async e=>{
  e.preventDefault();
  const btn=$('publish-btn'), msg=$('publish-msg');
  const date=$('f-date').value, time=$('f-time').value||'09:00';
  const data={type:$('f-type').value,title:$('f-title').value.trim(),body:$('f-body').value.trim(),link:$('f-link').value,due:date?date+'T'+time+':00+03:00':null};
  if(!data.title){msg.textContent=ERR['title-required'];return}
  btn.disabled=true;msg.textContent='جارٍ النشر…';
  try{
    const j=await api('publish',data);
    let text='انتشر الإعلان بجرس الموقع.';
    if($('f-push').checked){
      if(j.subscribers){const r=await sendAll(j.item.id,msg);text+=' ووصل إشعار إلى '+r.sent+' جهاز'+(r.gone?'، و'+r.gone+' أجهزة ألغت الاشتراك وانحذفت':'')+(r.failed?'، وفشل الإرسال لـ '+r.failed:'')+'.'}
      else text+=' ماكو أجهزة مشتركة بالإشعارات بعد.';
    }
    msg.textContent=text;
    e.target.reset();$('f-time').value='09:00';$('f-push').checked=true;preview();
    showPanel();
  }catch(err){msg.textContent=errText(err);if(err.status===401){sessionStorage.removeItem('caAdminKey');localStorage.removeItem('caAdminKey')}}
  btn.disabled=false;
});
$('list').addEventListener('click',async e=>{
  const b=e.target.closest('[data-del]');if(!b)return;
  if(b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='متأكد؟ اضغط مرة ثانية';setTimeout(()=>{if(b.isConnected){b.dataset.armed='';b.textContent='حذف'}},4000);return}
  b.disabled=true;
  try{await api('delete',{id:b.dataset.del});showPanel()}catch(err){b.textContent=errText(err)}
});
$('logout').addEventListener('click',()=>{sessionStorage.removeItem('caAdminKey');localStorage.removeItem('caAdminKey');location.reload()});
init();
})();
