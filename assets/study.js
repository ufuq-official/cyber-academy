/* مركز الدراسة: التمارين، بطاقات المراجعة، دفتر الملاحظات، حاسبة الدرجات، ولوحة التقدم. */
(function(){
'use strict';
const {esc,store,icon,toast}=window.CA;
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);

let notes=store.get('caNotes',{}),fav=store.get('caFav',[]),history=store.get('caHistory',[]),known=store.get('caKnown',[]);
if(!notes||typeof notes!=='object'||Array.isArray(notes))notes={};
if(!Array.isArray(fav))fav=[];if(!Array.isArray(history))history=[];if(!Array.isArray(known))known=[];
const lectureIds=new Set(library.map(x=>x.id));
const subjectName=id=>(subjects.find(s=>s.id===id)||{}).name||'';

/* الأيقونات داخل الصفحة */
document.querySelectorAll('[data-icon]').forEach(el=>{
  const svg=icon(el.dataset.icon);
  if(el.tagName==='SPAN'&&!el.textContent.trim())el.outerHTML=svg;else el.insertAdjacentHTML('afterbegin',svg);
});
$('crumb-sep').outerHTML=icon('chevron-left');

/* القوائم */
function opt(el,value,label){el.add(new Option(label,value))}
for(const id of ['subject','fsubject']){opt($(id),'all','كل المواد');subjects.forEach(s=>opt($(id),s.id,s.name))}
subjects.forEach(s=>{
  const g=document.createElement('optgroup');g.label=s.name;
  library.filter(x=>x.subject===s.id).forEach(x=>g.append(new Option(x.no+' — '+x.title,x.id)));
  $('lecture').append(g);
});

/* ---------- التبويبات ---------- */
const TABS=['quiz','flash','notes','grades','dash'];
let activeTab='quiz';
function tab(id,focus){
  if(!TABS.includes(id))id='quiz';activeTab=id;
  for(const s of TABS){$(s).hidden=s!==id;const t=$('tab-'+s);t.setAttribute('aria-selected',String(s===id));t.tabIndex=s===id?0:-1}
  if(focus)$('tab-'+id).focus();
  if(id==='dash')stats();
  const u=new URL(location.href);
  if(id==='quiz')u.searchParams.delete('tab');else u.searchParams.set('tab',id);
  history_replace(u);
}
function history_replace(u){try{window.history.replaceState(null,'',u.pathname+u.search)}catch{}}
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)tab(b.dataset.tab)});
document.querySelector('.tabs').addEventListener('keydown',e=>{
  const i=TABS.indexOf(activeTab);
  const map={ArrowLeft:1,ArrowRight:-1,Home:-99,End:99};
  if(!(e.key in map))return;e.preventDefault();
  let j=map[e.key]===-99?0:map[e.key]===99?TABS.length-1:(i+map[e.key]+TABS.length)%TABS.length;
  tab(TABS[j],true);
});

/* ---------- التمارين ---------- */
const LETTERS=['أ','ب','ج','د','هـ','و'];
let pool=[],index=0,score=0,mistakes=[],locked=false;
const bySubject=id=>lessons.filter(l=>$(id).value==='all'||l.subject===$(id).value);
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function quizLectures(){
  const list=$('quiz-lecture');list.replaceChildren();
  opt(list,'all','كل محاضرات المادة المختارة');
  bySubject('subject').forEach(l=>opt(list,l.id,l.title));
}
function begin(items){pool=shuffle(items);index=score=0;mistakes=[];locked=false;$('retry').hidden=true;question(true)}
function question(focus){
  const area=$('qarea');area.replaceChildren();
  if(!pool.length){area.innerHTML='<div class="empty">'+icon('list-checks')+'<p>لا توجد أسئلة لهذا الاختيار.</p></div>';return}
  if(index===pool.length){
    history.push({score,total:pool.length,date:new Date().toISOString()});store.set('caHistory',history);
    const p=Math.round(100*score/pool.length);
    area.innerHTML='<div class="score"><span class="muted">النتيجة</span><b>'+score+' من '+pool.length+'</b><span>'+(p===100?'ممتاز! أجبت عن كل الأسئلة بشكل صحيح.':p>=50?'أحسنت! راجع الأسئلة الخاطئة لتثبيت الفهم.':'لا بأس، راجع ملخص المحاضرة ثم أعد المحاولة.')+'</span></div>';
    $('retry').hidden=!mistakes.length;
    area.querySelector('b').setAttribute('tabindex','-1');area.querySelector('b').focus();
    return;
  }
  locked=false;const l=pool[index];
  area.insertAdjacentHTML('beforeend','<div class="quiz-progress"><span>السؤال '+(index+1)+' من '+pool.length+'</span><div class="progress" aria-hidden="true"><span style="width:'+Math.round(100*index/pool.length)+'%"></span></div></div>');
  const h=document.createElement('h3');h.textContent=l.question;h.tabIndex=-1;area.append(h);
  const box=document.createElement('div');box.className='options';box.setAttribute('role','group');box.setAttribute('aria-label','الخيارات');
  const fb=document.createElement('p');fb.className='feedback';fb.setAttribute('aria-live','polite');
  const next=document.createElement('button');next.type='button';next.className='btn btn-primary';next.textContent=index+1===pool.length?'عرض النتيجة':'السؤال التالي';next.disabled=true;
  shuffle(l.options.map((label,i)=>({label,i}))).forEach((o,n)=>{
    const b=document.createElement('button');b.type='button';b.className='option';
    b.innerHTML='<span class="key">'+LETTERS[n]+'</span><span>'+esc(o.label)+'</span>';
    b.onclick=()=>{
      if(locked)return;locked=true;
      const ok=o.i===l.answer;if(ok)score++;else mistakes.push(l);
      b.classList.add(ok?'correct':'wrong');
      if(!ok)box.querySelector('[data-i="'+l.answer+'"]')?.classList.add('correct');
      fb.className='feedback '+(ok?'ok':'bad');fb.textContent=(ok?'إجابة صحيحة. ':'إجابة غير صحيحة. ')+l.explanation;
      box.querySelectorAll('.option').forEach(z=>z.disabled=true);next.disabled=false;next.focus();
    };
    b.dataset.i=o.i;box.append(b);
  });
  next.onclick=()=>{index++;question(true)};
  area.append(box,fb,next);
  if(focus)h.focus();
}
$('subject').onchange=quizLectures;
const reqLecture=lessons.find(l=>l.id===params.get('lecture'));
const reqSubject=subjects.find(s=>s.id===params.get('subject'));
if(reqLecture)$('subject').value=reqLecture.subject;else if(reqSubject)$('subject').value=reqSubject.id;
quizLectures();
if(reqLecture)$('quiz-lecture').value=reqLecture.id;
$('start').onclick=()=>begin(bySubject('subject').filter(l=>$('quiz-lecture').value==='all'||l.id===$('quiz-lecture').value).flatMap(l=>[l,...(caPractice[l.id]||[])]));
$('retry').onclick=()=>begin(mistakes);

/* ---------- بطاقات المراجعة ---------- */
let cards=[],fi=0,flipped=false;
function makeCard(l,p,i){
  const id=l.id+'-'+i, m=p.match(/^([^:：]{1,40})[:：]\s*(.+)$/);
  if(m)return {id,lesson:l.title,front:m[1].trim(),back:m[2].trim(),hint:'ما معنى هذا المصطلح؟'};
  const words=p.split(/\s+/);
  if(words.length>5)return {id,lesson:l.title,front:words.slice(0,3).join(' ')+' …',back:p,hint:'أكمل العبارة'};
  return {id,lesson:l.title,front:'النقطة '+(i+1),back:p,hint:'تذكّر النقطة'};
}
function loadFlash(){cards=bySubject('fsubject').flatMap(l=>l.points.map((p,i)=>makeCard(l,p,i)));fi=0;flipped=false;displayFlash()}
function displayFlash(){
  const c=cards[fi];
  $('fcount').textContent=c?'البطاقة '+(fi+1)+' من '+cards.length:'لا توجد بطاقات';
  $('fbar').style.width=cards.length?Math.round(100*(fi+1)/cards.length)+'%':'0';
  $('flip').classList.toggle('is-flipped',flipped);
  $('ffront').innerHTML=c?'<small>'+esc(c.lesson)+' · '+esc(c.hint)+'</small><span>'+esc(c.front)+'</span><small>اضغط لعرض الإجابة</small>':'—';
  $('fback').innerHTML=c?'<span>'+esc(c.back)+'</span>':'—';
  $('flip').setAttribute('aria-label',c?(flipped?'الإجابة: '+c.back:c.hint+': '+c.front+'. اضغط لعرض الإجابة'):'لا توجد بطاقات');
  const isKnown=c&&known.includes(c.id);
  $('fstatus').textContent=c?(isKnown?'✓ حفظت هذه البطاقة':'')+' · حفظت '+cards.filter(x=>known.includes(x.id)).length+' من '+cards.length:'';
  $('known').disabled=!c||isKnown;
}
function move(n){if(cards.length)fi=(fi+n+cards.length)%cards.length;flipped=false;displayFlash()}
$('flip').onclick=()=>{flipped=!flipped;displayFlash()};
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('known').onclick=()=>{const c=cards[fi];if(c&&!known.includes(c.id)){known.push(c.id);store.set('caKnown',known);displayFlash();setTimeout(()=>move(1),350)}};
$('fsubject').onchange=loadFlash;
document.addEventListener('keydown',e=>{
  if(activeTab!=='flash'||e.altKey||e.ctrlKey||e.metaKey)return;
  const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'))return;
  if(e.key==='ArrowLeft'){e.preventDefault();move(1)}else if(e.key==='ArrowRight'){e.preventDefault();move(-1)}
});
if(reqSubject)$('fsubject').value=reqSubject.id;
loadFlash();

/* ---------- دفتر الملاحظات ---------- */
let saveTimer=null;
function showNotes(){const id=$('lecture').value;$('note').value=notes[id]||'';$('favorite').checked=fav.includes(id);$('nstatus').textContent='';listFav()}
function listFav(){
  const p=$('favorites');p.replaceChildren();
  library.filter(x=>fav.includes(x.id)).forEach(x=>{const b=document.createElement('button');b.type='button';b.className='btn btn-sm';b.textContent=x.title;b.onclick=()=>{$('lecture').value=x.id;showNotes()};p.append(b)});
  if(!p.children.length)p.innerHTML='<span class="muted">لا توجد محاضرات مفضلة بعد.</span>';
}
function persist(quiet){
  const id=$('lecture').value;
  if($('note').value.trim())notes[id]=$('note').value;else delete notes[id];
  fav=fav.filter(x=>x!==id);if($('favorite').checked)fav.push(id);
  const ok=store.set('caNotes',notes)&store.set('caFav',fav);
  $('nstatus').textContent=ok?(quiet?'حُفظ تلقائياً على هذا الجهاز.':'تم الحفظ على هذا الجهاز.'):'تعذّر الحفظ الدائم. صدّر نسخة احتياطية الآن.';
  listFav();
}
$('lecture').onchange=showNotes;
$('save').onclick=()=>persist(false);
$('favorite').onchange=()=>persist(true);
$('note').addEventListener('input',()=>{clearTimeout(saveTimer);$('nstatus').textContent='…';saveTimer=setTimeout(()=>persist(true),800)});
$('export').onclick=()=>{
  const data={app:'cyber-academy',version:1,exported:new Date().toISOString(),notes,favorites:fav,history,known,done:store.get('cyberDone',[])};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='cyber-academy-backup.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('import').onclick=()=>$('import-file').click();
$('import-file').onchange=async()=>{
  const f=$('import-file').files[0];$('import-file').value='';if(!f)return;
  try{
    if(f.size>2_000_000)throw Error('large');
    const data=JSON.parse(await f.text());
    if(!data||typeof data!=='object')throw Error('bad');
    let count=0;
    if(data.notes&&typeof data.notes==='object'&&!Array.isArray(data.notes))for(const [k,v] of Object.entries(data.notes))if(lectureIds.has(k)&&typeof v==='string'){notes[k]=v.slice(0,50000);count++}
    const ids=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'):[];
    fav=[...new Set([...fav,...ids(data.favorites).filter(x=>lectureIds.has(x))])];
    known=[...new Set([...known,...ids(data.known)])];
    const done=store.get('cyberDone',[]);store.set('cyberDone',[...new Set([...(Array.isArray(done)?done:[]),...ids(data.done).filter(x=>lectureIds.has(x))])]);
    if(Array.isArray(data.history)){const seen=new Set(history.map(h=>h.date));data.history.filter(h=>h&&Number.isFinite(+h.score)&&Number.isFinite(+h.total)&&!seen.has(h.date)).forEach(h=>history.push({score:+h.score,total:+h.total,date:String(h.date||'')}))}
    store.set('caNotes',notes);store.set('caFav',fav);store.set('caKnown',known);store.set('caHistory',history);
    showNotes();displayFlash();
    toast('تم استيراد النسخة: '+count+' ملاحظة.');
  }catch{toast('تعذّر قراءة الملف. اختر ملف نسخة احتياطية صدّرته من الموقع.')}
};
const reqNote=params.get('lecture');
if(reqNote&&lectureIds.has(reqNote))$('lecture').value=reqNote;
showNotes();

/* ---------- حاسبة الدرجات ---------- */
const gradeIds=['earned','maxearned','final','maxfinal'];
const savedGrades=store.get('caGrades',null);
if(savedGrades&&typeof savedGrades==='object')gradeIds.forEach(id=>{if(Number.isFinite(+savedGrades[id])&&savedGrades[id]!=='')$(id).value=savedGrades[id]});
function fmt(x){return (Math.round(x*100)/100).toString()}
function grade(){
  const v=gradeIds.map(id=>$(id).valueAsNumber),[a,b,c,dd]=v;
  if(!(v.every(Number.isFinite)&&b>0&&dd>0&&a>=0&&a<=b&&c>=0&&c<=dd)){$('total').textContent='—';$('needed').textContent='أدخل درجات صحيحة ضمن الحد الأعلى لكل جزء.';return}
  store.set('caGrades',Object.fromEntries(gradeIds.map(id=>[id,$(id).value])));
  $('total').textContent=fmt((a+c)/(b+dd)*100)+'%';
  const need=.5*(b+dd)-a;
  $('needed').textContent=need<=0?'وصلت إلى 50% من المجموع بدرجة السعي وحدها.':need>dd?'لا يمكن الوصول إلى 50% من المجموع حتى بالدرجة الكاملة في النهائي.':'للوصول إلى 50% من المجموع تحتاج '+fmt(need)+' من '+fmt(dd)+' في النهائي.';
}
gradeIds.forEach(id=>$(id).addEventListener('input',grade));grade();

/* ---------- لوحة التقدم ---------- */
function stats(){
  let done=store.get('cyberDone',[]);if(!Array.isArray(done))done=[];
  const p=$('stats');
  const rows=subjects.map(s=>{const ls=library.filter(l=>l.subject===s.id),n=ls.filter(l=>done.includes(l.id)).length;
    return '<a class="lecture-row" href="./?subject='+s.id+'" data-subject="'+s.id+'"><span class="num">'+icon(s.icon)+'</span><span class="body"><span class="title">'+esc(s.name)+'</span><span class="sub">'+n+' من '+ls.length+' محاضرة</span><span class="progress" aria-hidden="true"><span style="width:'+(ls.length?Math.round(100*n/ls.length):0)+'%;background:var(--s)"></span></span></span></a>'}).join('');
  const sum=history.reduce((a,x)=>a+Number(x.score||0),0),total=history.reduce((a,x)=>a+Number(x.total||0),0);
  const allDone=library.filter(l=>done.includes(l.id)).length;
  const recent=history.slice(-5).reverse().map(h=>'<li>'+esc(h.score)+' من '+esc(h.total)+' <small class="muted">· '+(h.date?new Date(h.date).toLocaleDateString('ar-IQ',{day:'numeric',month:'long'}):'')+'</small></li>').join('');
  p.innerHTML='<div class="stats"><span class="stat">'+icon('circle-check')+'المحاضرات المكتملة <b>'+allDone+'</b> من '+library.length+'</span><span class="stat">'+icon('list-checks')+'التمارين المنجزة <b>'+history.length+'</b></span><span class="stat">'+icon('chart-no-axes-column')+'دقة الإجابات <b>'+(total?Math.round(sum/total*100)+'%':'—')+'</b></span><span class="stat">'+icon('layers')+'البطاقات المحفوظة <b>'+known.length+'</b></span></div>'+
    '<div class="lecture-list">'+rows+'</div>'+(recent?'<div><h3>آخر نتائج التمارين</h3><ul>'+recent+'</ul></div>':'');
}

tab(params.get('tab')||'quiz');
})();
