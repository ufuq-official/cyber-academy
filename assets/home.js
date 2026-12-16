/* الصفحة الرئيسية: المكتبة، المواد، صفحة المحاضرة، البحث، ومختبر الأدوات. */
(function(){
'use strict';
const {esc,store,icon,setActive}=window.CA;
/* يعزل المقاطع اللاتينية (مثل C++) داخل النص العربي حتى تظهر الرموز في مكانها الصحيح. */
const LATIN=/([A-Za-z][A-Za-z0-9+#.]*(?:[ ][A-Za-z0-9][A-Za-z0-9+#.]*)*)/;
const bidi=s=>String(s??'').split(LATIN).map((part,i)=>i%2?'<bdi>'+esc(part)+'</bdi>':esc(part)).join('');
const $=id=>document.getElementById(id);
const view=$('view'), tools=$('tools');

const subjectMap=new Map(subjects.map(s=>[s.id,s]));
const lessonMap=new Map(lessons.map(l=>[l.id,l]));
const entries=library.map(e=>({...e,lesson:lessonMap.get(e.lesson||e.id)||null}));
const byId=new Map(entries.map(e=>[e.id,e]));
const ofSubject=id=>entries.filter(e=>e.subject===id);
const hasPdf=e=>e.pdf!==false&&!!e.file;
const pdfPath=e=>'lectures/'+encodeURIComponent(e.file);
const readerLink=(e,page)=>'reader.html?file='+encodeURIComponent(e.file)+(page?'&page='+page:'');
const numberIn=e=>ofSubject(e.subject).indexOf(e)+1;

let saved=store.get('cyberDone',[]);
let done=new Set(Array.isArray(saved)?saved.filter(id=>byId.has(id)):[]);
let offline=new Set();
const saveDone=()=>store.set('cyberDone',[...done]);

function normalized(s){return String(s).normalize('NFKC').toLowerCase().replace(/[ً-ٰٟـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').trim()}
const haystack=new Map(entries.map(e=>{const s=subjectMap.get(e.subject);return [e.id,normalized([e.title,e.no,e.source,e.teacher,s.name,s.en,s.teacher,e.lesson?.title,e.lesson?.summary,...(e.lesson?.points||[])].filter(Boolean).join(' '))]}));

/* ---------- أجزاء مشتركة ---------- */
function pct(n,t){return t?Math.round(100*n/t):0}
function progressBar(n,t,label){return '<div class="progress" role="progressbar" aria-label="'+esc(label)+'" aria-valuemin="0" aria-valuemax="'+t+'" aria-valuenow="'+n+'" aria-valuetext="'+n+' من '+t+'"><span style="width:'+pct(n,t)+'%"></span></div>'}
function crumbs(items){return '<nav class="breadcrumbs" aria-label="مسار التنقل">'+items.map((it,i)=>(i?icon('chevron-left'):'')+(it.href?'<a href="'+it.href+'">'+esc(it.label)+'</a>':'<span aria-current="page">'+esc(it.label)+'</span>')).join('')+'</nav>'}
function searchBox(placeholder){return '<div class="searchbox" role="search">'+icon('search')+'<label for="search" class="visually-hidden">ابحث في المكتبة</label><input type="search" id="search" placeholder="'+esc(placeholder||'ابحث باسم المادة أو المحاضرة أو أي مصطلح…')+'" autocomplete="off" enterkeyhint="search"></div><p id="search-status" class="visually-hidden" role="status" aria-live="polite"></p>'}
/* المحاضرة «جديدة» لثلاثة أيام من تاريخ نشرها في كروب المادة (posted في library.js). */
function isNew(e){if(!e.posted)return false;const t=Date.parse(e.posted+'T00:00:00+03:00');return !isNaN(t)&&Date.now()-t<3*864e5}
function row(e){
  const s=subjectMap.get(e.subject), isDone=done.has(e.id);
  const bits=[esc(e.no)];
  if(hasPdf(e))bits.push(e.pages+' صفحة');else bits.push('مراجعة فقط');
  if(isNew(e))bits.push('<span class="badge badge-accent">'+icon('sparkles')+'جديدة</span>');
  return '<a class="lecture-row'+(isDone?' is-done':'')+'" href="./?lecture='+e.id+'" data-subject="'+e.subject+'">'+
    '<span class="num" aria-hidden="true">'+(isDone?icon('check'):numberIn(e))+'</span>'+
    '<span class="body"><span class="title">'+bidi(e.title)+'</span><span class="sub">'+bits.join(' · ')+(isDone?' · <span class="badge badge-ok">'+icon('check')+'تمت الدراسة</span>':'')+(offline.has(e.file)&&hasPdf(e)?' · <span class="badge">'+icon('download')+'محفوظة</span>':'')+'</span></span>'+
    '<span class="visually-hidden">'+esc(s.name)+'</span>'+icon('chevron-left','chev')+'</a>';
}
function subjectCard(s){
  const list=ofSubject(s.id), n=list.filter(e=>done.has(e.id)).length;
  return '<a class="subject-card" href="./?subject='+s.id+'" data-subject="'+s.id+'">'+
    '<span class="top"><span class="subject-tile">'+icon(s.icon)+'</span><span class="code">'+esc(s.code)+'</span></span>'+
    '<strong>'+esc(s.name)+'</strong><span class="en">'+esc(s.en)+'</span>'+
    '<span class="foot"><span class="row"><span>'+list.length+' محاضرة</span><span>'+n+' من '+list.length+'</span></span>'+progressBar(n,list.length,'تقدم '+s.name)+'</span></a>';
}

/* ---------- الواجهات ---------- */
function homeView(){
  const total=entries.length, n=done.size;
  const last=store.get('caLastRead',null);
  const le=last&&entries.find(e=>e.file===last.file&&hasPdf(e));
  const page=le&&Number.isSafeInteger(last.page)&&last.page>=1?last.page:null;
  const resume=page?'<a class="resume" href="'+readerLink(le,page)+'" style="text-decoration:none;color:inherit"><span class="ring">'+icon('history')+'</span><span class="body"><h2>أكمل من حيث توقفت</h2><p>'+bidi(le.title)+' · الصفحة '+page+'</p></span>'+icon('chevron-left','chev')+'</a>':'';
  const dated=entries.filter(e=>e.posted).sort((a,b)=>a.posted<b.posted?1:a.posted>b.posted?-1:0);
  const latest=(dated.length>=3?dated.slice(0,3):entries.slice(-3).reverse()).map(row).join('');
  const today=todayCard();
  return {
    head:'<section class="hero"><div><div class="eyebrow"><bdi dir="ltr">2026 – 2027</bdi> · المرحلة الأولى</div><h1 tabindex="-1">مكتبة المحاضرات</h1><p class="lead">محاضرات المرحلة الأولى في مكان واحد: اقرأ الملف الأصلي، راجع الملخص، واختبر فهمك. كل تقدمك يُحفظ على جهازك.</p></div>'+
      '<div class="stats"><span class="stat">'+icon('layers')+'<b>'+subjects.length+'</b> مواد</span><span class="stat">'+icon('file-text')+'<b>'+total+'</b> محاضرة</span><span class="stat">'+icon('circle-check')+'أنجزت <b>'+n+'</b> من '+total+'</span></div></section>',
    search:true,
    after:()=>window.CA.notices.fillHome(),
    body:'<div id="home-push"></div>'+resume+'<div id="home-upcoming"></div>'+today+
      '<section class="section"><div class="section-head"><h2>المواد الدراسية</h2></div><div class="grid subject-grid">'+subjects.map(subjectCard).join('')+'</div></section>'+
      '<section class="section"><div class="section-head"><h2>أحدث المحاضرات</h2><a href="./?view=all">عرض الكل</a></div><div class="lecture-list">'+latest+'</div></section>'+
      '<section class="section"><div class="section-head"><h2>أدوات الدراسة</h2></div><div class="quick">'+
        '<a href="study.html"><span class="subject-tile">'+icon('graduation-cap')+'</span><span>مركز الدراسة<small>تمارين وبطاقات مراجعة ودفتر ملاحظات</small></span></a>'+
        '<a href="./?view=tools"><span class="subject-tile">'+icon('flask-conical')+'</span><span>مختبر الأدوات<small>محولات الأعداد والبوابات المنطقية</small></span></a>'+
        '<a href="study.html?tab=dash"><span class="subject-tile">'+icon('chart-no-axes-column')+'</span><span>تقدمي<small>ما أنجزته في كل مادة</small></span></a>'+
      '</div></section>'
  };
}
function todayCard(){
  const st=window.CA.scheduleStatus();if(!st)return '';
  const {DAY_NAMES,toMin,timeRange,sessionCard,untilText}=window.CA;
  const dayWord=()=>st.nextOffset===1?'غداً ('+DAY_NAMES[st.next.day]+')':'يوم '+DAY_NAMES[st.next.day];
  const state=x=>st.current===x?'now':toMin(x.end)<=st.now.min?'past':st.next===x?'next':'';
  let inner;
  if(st.today.length){
    const left=st.today.filter(x=>toMin(x.end)>st.now.min);
    const hint=st.current?'<p class="muted" style="margin:0">'+esc(st.current.name)+' الآن، تنتهي '+untilText(toMin(st.current.end)-st.now.min)+'.</p>':left.length&&st.next&&st.nextOffset===0?'<p class="muted" style="margin:0">المحاضرة التالية '+untilText(toMin(st.next.start)-st.now.min)+'.</p>':!left.length?'<p class="muted" style="margin:0">انتهت محاضرات اليوم.'+(st.next?' التالية: '+esc(st.next.name)+' '+dayWord()+'، '+timeRange(st.next.start,st.next.end)+'.':'')+'</p>':'';
    inner=hint+'<div class="sessions">'+st.today.map(x=>sessionCard(x,state(x))).join('')+'</div>';
  }else{
    inner='<div class="callout">'+icon('calendar-days')+'<p>لا توجد محاضرات اليوم.'+(st.next?' أقرب محاضرة: <b>'+esc(st.next.name)+'</b> '+dayWord()+'، '+timeRange(st.next.start,st.next.end)+'.':'')+'</p></div>';
  }
  return '<section class="section"><div class="section-head"><h2>محاضرات اليوم · '+st.dayName+'</h2><a href="schedule.html">الجدول الكامل</a></div><div class="card today-card">'+inner+'</div></section>';
}
function allView(){
  return {
    head:crumbs([{label:'الرئيسية',href:'./'},{label:'كل المحاضرات'}])+'<div class="hero"><div><h1 tabindex="-1">كل المحاضرات</h1><p class="lead">'+entries.length+' محاضرة ومراجعة موزعة على '+subjects.length+' مواد.</p></div></div>',
    search:true,
    body:subjects.map(s=>'<section class="section" data-subject="'+s.id+'"><div class="section-head"><h2 style="display:flex;align-items:center;gap:10px"><span class="subject-tile">'+icon(s.icon)+'</span>'+esc(s.name)+'</h2><a href="./?subject='+s.id+'">صفحة المادة</a></div><div class="lecture-list">'+ofSubject(s.id).map(row).join('')+'</div></section>').join('')
  };
}
function subjectView(id){
  const s=subjectMap.get(id), list=ofSubject(id), n=list.filter(e=>done.has(e.id)).length;
  return {
    head:crumbs([{label:'الرئيسية',href:'./'},{label:s.name}])+
      '<section class="card" data-subject="'+id+'" style="display:grid;gap:14px"><div style="display:flex;align-items:center;gap:14px"><span class="subject-tile" style="width:56px;height:56px;border-radius:16px">'+icon(s.icon)+'</span><div style="min-width:0"><h1 tabindex="-1" style="margin:0">'+esc(s.name)+'</h1><div class="muted ltr" style="text-align:end;display:block">'+esc(s.en)+(s.teacher?' · '+esc(s.teacher):'')+'</div></div></div>'+
      '<div class="meta"><span class="badge">'+list.length+' محاضرة</span><span class="badge badge-ok">'+icon('check')+n+' مكتملة</span></div>'+progressBar(n,list.length,'تقدمك في '+s.name)+
      '<div class="btn-row"><a class="btn btn-soft" href="study.html?subject='+id+'">'+icon('list-checks')+'تدرّب على أسئلة المادة</a><a class="btn" href="study.html?tab=flash&subject='+id+'">'+icon('layers')+'بطاقات المراجعة</a></div></section>',
    search:false,
    body:'<section class="section"><div class="section-head"><h2>المحاضرات</h2></div><div class="lecture-list">'+list.map(row).join('')+'</div></section>'
  };
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const LETTERS=['أ','ب','ج','د','هـ','و'];
function lectureView(id){
  const e=byId.get(id), s=subjectMap.get(e.subject), l=e.lesson, pdf=hasPdf(e);
  const list=ofSubject(e.subject), i=list.indexOf(e), prev=list[i-1], next=list[i+1];
  const teacher=e.teacher||s.teacher;
  const notes=store.get('caNotes',{});const note=notes&&typeof notes==='object'?String(notes[e.id]||''):'';
  const primary=pdf?'<a class="btn btn-primary" href="'+readerLink(e)+'">'+icon('book-open')+'اقرأ المحاضرة</a>':e.review?'<a class="btn btn-primary" href="'+esc(e.review)+'">'+icon('book-open')+'افتح المراجعة الكاملة</a>':'';
  const summary='<section class="card notes-card" id="notes" aria-busy="true"><div class="card-title"><span class="subject-tile">'+icon('book-open')+'</span><h2>شرح المحاضرة</h2></div><p class="muted">جارٍ تحميل الشرح…</p></section>';
  const shortSummary=l?'<section class="card"><div class="card-title"><span class="subject-tile">'+icon('lightbulb')+'</span><h2>ملخص المحاضرة</h2></div><p>'+esc(l.summary)+'</p><ul class="points">'+l.points.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul><h3>مثال</h3><pre>'+esc(l.example)+'</pre></section>':
    '<div class="callout">'+icon('file-text')+'<p>لا يوجد ملخص مكتوب لهذه المحاضرة بعد. يمكنك قراءة الملف الأصلي كاملاً من زر «اقرأ المحاضرة».</p></div>';
  const code=(codeExamples[e.id]||[]).map((c,k)=>'<details class="disclosure"><summary>'+icon('code-xml')+'<span>مثال برمجي: '+esc(c[0])+'</span></summary><div class="disclosure-body"><pre>'+esc(c[1])+'</pre><div class="btn-row" style="margin-bottom:10px"><button type="button" class="btn btn-sm" data-copy="'+k+'">'+icon('copy')+'نسخ الكود</button></div><small>الناتج:</small><pre>'+esc(c[2])+'</pre></div></details>').join('');
  const codeBlock=code?'<section class="card"><div class="card-title"><span class="subject-tile">'+icon('code-xml')+'</span><h2>أمثلة برمجية</h2></div>'+code+'</section>':'';
  const quiz=l?'<section class="card" id="quiz"><div class="card-title"><span class="subject-tile">'+icon('list-checks')+'</span><h2>سؤال تدريبي</h2></div><p style="font-weight:700">'+esc(l.question)+'</p><div class="options" role="group" aria-label="الخيارات">'+shuffle(l.options.map((o,k)=>({o,k}))).map((x,n)=>'<button type="button" class="option" data-option="'+x.k+'"><span class="key">'+LETTERS[n]+'</span><span>'+esc(x.o)+'</span></button>').join('')+'</div><p class="feedback" data-feedback aria-live="polite"></p><a class="btn btn-soft" href="study.html?lecture='+encodeURIComponent(l.id)+'">'+icon('graduation-cap')+'تدرّب على المحاضرة في مركز الدراسة</a></section>':'';
  const tocCard='<section class="card toc-card" id="toc-aside" hidden><div class="card-title"><h3>'+icon('list')+'محتويات الشرح</h3></div><nav aria-label="محتويات الشرح"><ol class="toc" data-toc></ol></nav></section>';
  const fileCard=pdf?'<section class="card"><div class="card-title"><h3>ملف المحاضرة</h3></div><div class="stack" style="gap:8px">'+
      '<a class="btn btn-block" href="'+pdfPath(e)+'" target="_blank" rel="noopener">'+icon('external-link')+'فتح PDF في المتصفح</a>'+
      '<a class="btn btn-block" href="'+pdfPath(e)+'" download>'+icon('download')+'تحميل PDF</a>'+
      '<button type="button" class="btn btn-block" data-offline aria-pressed="'+offline.has(e.file)+'">'+icon(offline.has(e.file)?'circle-check':'wifi-off')+(offline.has(e.file)?'محفوظة للقراءة دون إنترنت':'احفظها للقراءة دون إنترنت')+'</button>'+
      '<a class="btn btn-block btn-ghost" href="https://github.com/ufuq-official/cyber-academy/blob/main/'+pdfPath(e)+'" target="_blank" rel="noopener noreferrer">'+icon('external-link')+'نسخة احتياطية على GitHub</a>'+
    '</div></section>':'<div class="callout">'+icon('file-text')+'<p>ملف PDF الأصلي لهذه المحاضرة غير منشور على الموقع، والمراجعة متاحة بدلاً منه.</p></div>';
  const noteCard='<section class="card"><div class="card-title"><h3>ملاحظاتي</h3></div>'+(note.trim()?'<p class="muted" style="white-space:pre-line;max-height:9em;overflow:hidden">'+esc(note.slice(0,280))+(note.length>280?'…':'')+'</p>':'<p class="muted">لم تكتب ملاحظات لهذه المحاضرة بعد.</p>')+'<a class="btn btn-block" href="study.html?tab=notes&lecture='+e.id+'">'+icon('notebook-pen')+(note.trim()?'تعديل الملاحظات':'اكتب ملاحظة')+'</a></section>';
  const pager='<nav class="pager" aria-label="المحاضرات المجاورة">'+(prev?'<a class="prev" href="./?lecture='+prev.id+'"><small>'+icon('chevron-right')+'السابقة</small><b>'+bidi(prev.title)+'</b></a>':'<span></span>')+(next?'<a class="next" href="./?lecture='+next.id+'"><small>التالية'+icon('chevron-left')+'</small><b>'+bidi(next.title)+'</b></a>':'<span></span>')+'</nav>';
  return {
    head:crumbs([{label:'الرئيسية',href:'./'},{label:s.name,href:'./?subject='+s.id},{label:e.no}])+
      '<header class="lecture-head" data-subject="'+e.subject+'" data-lecture="'+e.id+'">'+
        '<div class="meta"><span class="subject-tile" style="width:30px;height:30px;border-radius:9px">'+icon(s.icon)+'</span><span class="badge">'+esc(s.name)+'</span><span class="badge">'+esc(e.no)+'</span>'+(pdf?'<span class="badge">'+e.pages+' صفحة</span>':'<span class="badge badge-warn">مراجعة فقط</span>')+'</div>'+
        '<h1 tabindex="-1">'+bidi(e.title)+'</h1>'+
        '<div class="source">'+esc(e.source)+(teacher?' · '+esc(teacher):'')+'</div>'+
        '<div class="lecture-actions">'+primary+'<button type="button" class="btn" data-done aria-pressed="'+done.has(e.id)+'">'+doneLabel(e.id)+'</button>'+(l?'<a class="btn" href="#quiz">'+icon('list-checks')+'اختبر نفسك</a>':'')+'<button type="button" class="btn btn-ghost" data-print>'+icon('printer')+'طباعة الشرح</button>'+'</div>'+
      '</header>',
    search:false,
    after:()=>loadNotes(e,shortSummary),
    body:'<div class="lecture-layout" data-lecture="'+e.id+'"><div class="stack">'+summary+codeBlock+quiz+'</div><aside class="lecture-aside stack">'+tocCard+fileCard+noteCard+'</aside></div>'+pager
  };
}
/* شرح المحاضرة: ملف notes/<id>.md يُعرض بعارض caNotes. إن لم يوجد يظهر الملخص القصير القديم. */
const NOTES_V='090'; // يطابق V في sw.js
const notesCache=new Map();
function fetchNotes(id){
  if(!notesCache.has(id))notesCache.set(id,fetch('notes/'+encodeURIComponent(id)+'.md?v='+NOTES_V).then(r=>{if(!r.ok)throw new Error(r.status);return r.text()}).catch(err=>{notesCache.delete(id);throw err}));
  return notesCache.get(id);
}
function loadNotes(e,fallback){
  const box=$('notes');if(!box)return;
  fetchNotes(e.id).then(md=>{
    if($('notes')!==box)return;
    const out=window.caNotes.render(md,{page:hasPdf(e)?n=>readerLink(e,n):null});
    const toc=out.toc.map(t=>'<li><a href="#'+t.id+'">'+t.html+'</a></li>').join('');
    box.removeAttribute('aria-busy');
    box.innerHTML='<div class="card-title"><span class="subject-tile">'+icon('book-open')+'</span><h2>شرح المحاضرة</h2></div>'+
      (out.toc.length>2?'<details class="disclosure toc-inline"><summary>'+icon('list')+'<span>محتويات الشرح ('+out.toc.length+' أقسام)</span></summary><div class="disclosure-body"><ol class="toc">'+toc+'</ol></div></details>':'')+
      '<div class="notes">'+out.html+'</div>';
    const aside=$('toc-aside');
    if(aside&&out.toc.length>2){aside.querySelector('[data-toc]').innerHTML=toc;aside.hidden=false}
    if(location.hash){const t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView()}
  }).catch(()=>{
    if($('notes')!==box)return;
    box.outerHTML=fallback||'<div class="callout">'+icon('file-text')+'<p>تعذر تحميل الشرح الآن. تأكد من الاتصال، أو اقرأ الملف الأصلي من زر «اقرأ المحاضرة».</p></div>';
  });
}
function doneLabel(id){return done.has(id)?icon('circle-check')+'تمت الدراسة':icon('check')+'تحديد كمكتملة'}
function toolsView(){
  return {head:crumbs([{label:'الرئيسية',href:'./'},{label:'مختبر الأدوات'}])+'<div class="hero"><div><h1 tabindex="-1">مختبر الأدوات</h1><p class="lead">أدوات تفاعلية مبنية على محاضرات المنطق الرقمي وتمثيل البيانات. جرّب وغيّر القيم وشاهد النتيجة فوراً.</p></div></div>',search:false,body:''};
}

/* ---------- البحث ---------- */
function searchResults(q){
  const words=normalized(q).split(/\s+/).filter(Boolean);
  const list=entries.filter(e=>words.every(w=>haystack.get(e.id).includes(w)));
  $('search-status').textContent=list.length?list.length+' نتيجة':'لا توجد نتائج';
  return '<section class="section"><div class="section-head"><h2>نتائج البحث <small>('+list.length+')</small></h2></div>'+(list.length?'<div class="lecture-list">'+list.map(row).join('')+'</div>':'<div class="empty">'+icon('search')+'<p>لم نجد محاضرة مطابقة. جرّب كلمة أخرى أو تصفح <a href="./?view=all">كل المحاضرات</a>.</p></div>')+'</section>';
}

/* ---------- التوجيه ---------- */
let current=null;
function parse(){
  const p=new URLSearchParams(location.search);
  const lec=p.get('lecture'), sub=p.get('subject'), v=p.get('view');
  if(lec&&byId.has(lec))return {name:'lecture',id:lec};
  if(sub&&subjectMap.has(sub))return {name:'subject',id:sub};
  if(v==='all'||v==='tools')return {name:v};
  return {name:'home'};
}
let rendered=null;
function render(focus){
  const r=parse();current=r;rendered=location.search;
  const v=r.name==='lecture'?lectureView(r.id):r.name==='subject'?subjectView(r.id):r.name==='all'?allView():r.name==='tools'?toolsView():homeView();
  view.innerHTML=v.head+(v.search?searchBox():'')+'<div id="view-body">'+v.body+'</div>';
  tools.hidden=r.name!=='tools';
  const s=$('search');if(s)s.addEventListener('input',onSearch);
  if(v.after)v.after();
  const e=r.name==='lecture'?byId.get(r.id):null;
  setActive(r.name==='lecture'?'lecture:'+r.id+':'+e.subject:r.name==='subject'?'subject:'+r.id:r.name);
  const t=r.name==='lecture'?e.title:r.name==='subject'?subjectMap.get(r.id).name:r.name==='all'?'كل المحاضرات':r.name==='tools'?'مختبر الأدوات':'';
  document.title=(t?t+' | ':'')+'Cyber Academy | أكاديمية الأمن السيبراني';
  if(focus){window.scrollTo(0,0);view.querySelector('h1')?.focus({preventScroll:true})}
}
let bodyCache='';
function onSearch(){
  const q=$('search').value.trim(), body=$('view-body');
  if(q){if(!bodyCache)bodyCache=body.innerHTML;body.innerHTML=searchResults(q)}
  else if(bodyCache){body.innerHTML=bodyCache;bodyCache='';$('search-status').textContent=''}
}
function go(url){history.pushState(null,'',url);bodyCache='';render(true)}
document.addEventListener('click',ev=>{
  const a=ev.target.closest('a[href]');
  if(a&&!ev.defaultPrevented&&ev.button===0&&!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey&&!ev.altKey&&!a.target&&!a.hasAttribute('download')){
    const url=new URL(a.href,location.href);
    if(url.origin===location.origin&&url.pathname===location.pathname&&url.search!==location.search){ev.preventDefault();go(url.pathname+url.search);return}
    if(url.origin===location.origin&&url.pathname===location.pathname&&url.hash&&url.search===location.search){return}
  }
  const b=ev.target.closest('button');if(!b)return;
  const holder=b.closest('[data-lecture]');const item=holder&&byId.get(holder.dataset.lecture);
  if(b.hasAttribute('data-print')){window.print();return}
  if(!item)return;
  if(b.hasAttribute('data-done')){
    if(done.has(item.id))done.delete(item.id);else done.add(item.id);saveDone();
    b.innerHTML=doneLabel(item.id);b.setAttribute('aria-pressed',String(done.has(item.id)));
    window.CA.toast(done.has(item.id)?'أحسنت! سُجّلت المحاضرة كمكتملة.':'أُلغي تحديد المحاضرة كمكتملة.',2200);return;
  }
  if(b.hasAttribute('data-option')&&item.lesson){
    const l=item.lesson, ok=+b.dataset.option===l.answer, fb=holder.querySelector('[data-feedback]')||document.querySelector('[data-feedback]');
    if(ok){b.classList.add('correct');b.parentElement.querySelectorAll('.option').forEach(o=>o.disabled=true);fb.className='feedback ok';fb.textContent='إجابة صحيحة! '+l.explanation}
    else{b.classList.add('wrong');b.disabled=true;fb.className='feedback bad';fb.textContent='إجابة غير صحيحة، حاول مرة أخرى.'}
    return;
  }
  if(b.hasAttribute('data-copy')){
    const c=codeExamples[item.id]?.[+b.dataset.copy];if(!c)return;
    navigator.clipboard.writeText(c[1]).then(()=>{b.innerHTML=icon('check')+'تم النسخ'},()=>{b.textContent='حدّد الكود وانسخه يدوياً'});return;
  }
  if(b.hasAttribute('data-offline')&&hasPdf(item)){
    b.disabled=true;
    const was=offline.has(item.file);
    (was?window.CA.removePdf(item.file):window.CA.savePdf(item.file)).then(()=>{
      if(was)offline.delete(item.file);else offline.add(item.file);
      b.setAttribute('aria-pressed',String(!was));
      b.innerHTML=icon(!was?'circle-check':'wifi-off')+(!was?'محفوظة للقراءة دون إنترنت':'احفظها للقراءة دون إنترنت');
      window.CA.toast(!was?'حُفظت المحاضرة على جهازك ويمكنك قراءتها دون إنترنت.':'أُزيلت النسخة المحفوظة من جهازك.');
    }).catch(()=>window.CA.toast('تعذر حفظ الملف. تأكد من الاتصال وحاول مجدداً.')).finally(()=>{b.disabled=false});
  }
});
window.addEventListener('popstate',()=>{if(location.search===rendered)return;bodyCache='';render(true)});
window.addEventListener('pageshow',e=>{if(e.persisted){saved=store.get('cyberDone',[]);done=new Set(Array.isArray(saved)?saved.filter(id=>byId.has(id)):[]);render(false)}});

/* ---------- مختبر الأدوات ---------- */
function latinDigits(s){return s.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c<'۰'?1632:1776))).replace(/^[−–]/,'-')}
function convert(){
  const s=latinDigits($('number').value.trim()).replace(/\s+/g,''), base=+$('base').value, out=$('converted');
  const re={2:/^[01]+$/,8:/^[0-7]+$/,10:/^\d+$/,16:/^[0-9a-f]+$/i}[base];
  if(!re.test(s)||s.length>128){out.textContent='أدخل عدداً صحيحاً غير سالب صالحاً في النظام المختار.';return}
  const n=BigInt(({2:'0b',8:'0o',10:'',16:'0x'})[base]+s);
  out.textContent=[2,8,10,16].map(x=>({2:'BIN',8:'OCT',10:'DEC',16:'HEX'}[x]).padEnd(4)+'= '+n.toString(x).toUpperCase()).join('\n');
}
let A=0,B=0;
function gates(){
  const ba=$('a'), bb=$('b');
  ba.textContent='A = '+A;bb.textContent='B = '+B;
  ba.setAttribute('aria-pressed',String(!!A));bb.setAttribute('aria-pressed',String(!!B));
  const rows=[['NOT A',1-A],['AND',A&B],['OR',A|B],['XOR',A^B],['NAND',1-(A&B)],['NOR',1-(A|B)],['XNOR',1-(A^B)]];
  $('gates').innerHTML='<thead><tr><th scope="col">Gate</th><th scope="col">Output</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td class="'+(r[1]?'on':'')+'">'+r[1]+'</td></tr>').join('')+'</tbody>';
}
function signed(){
  const x=latinDigits($('signed-value').value.trim()), w=Number($('signed-width').value), out=$('signed-result');
  if(!/^-?\d{1,12}$/.test(x)){out.textContent='أدخل عدداً صحيحاً.';return}
  const n=BigInt(x),half=1n<<BigInt(w-1),full=half*2n;
  if(n< -half||n>=half){out.textContent='المدى المسموح: '+(-half)+' إلى '+(half-1n);return}
  const bits=y=>y.toString(2).padStart(w,'0');
  if(n>=0n){out.textContent='Binary = '+bits(n);return}
  const mask=full-1n, flipped=(-n)^mask;
  out.textContent='|x|   = '+bits(-n)+'\nNOT   = '+bits(flipped)+'\n+ 1   = '+bits((flipped+1n)&mask);
}
function coding(){
  const x=latinDigits($('code-value').value.trim()),out=$('code-result');
  if(!/^\d{1,12}$/.test(x)){out.textContent='أدخل عدداً صحيحاً غير سالب (حتى 12 رقماً).';return}
  const n=BigInt(x), binary=n.toString(2), gray=(n^(n>>1n)).toString(2).padStart(binary.length,'0');
  out.textContent='BCD    = '+x.split('').map(dg=>Number(dg).toString(2).padStart(4,'0')).join(' ')+'\nBinary = '+binary+'\nGray   = '+gray;
}
$('base').addEventListener('change',convert);$('number').addEventListener('input',convert);
$('a').addEventListener('click',()=>{A=1-A;gates()});$('b').addEventListener('click',()=>{B=1-B;gates()});
$('signed-value').addEventListener('input',signed);$('signed-width').addEventListener('change',signed);$('code-value').addEventListener('input',coding);
convert();gates();signed();coding();

render(false);
window.CA.cachedPdfs().then(set=>{if(set.size){offline=set;if(!$('search')?.value)render(false)}});
})();
