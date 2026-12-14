'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const subjectMap=new Map(subjects.map(s=>[s[0],s]));
const lessonMap=new Map(lessons.map(l=>[l.id,l]));
const entries=library.map(([id,subject,title,source,file,pages,state])=>({id,subject,title,source,file,pages,state,lesson:lessonMap.get(id==='l1b'?'l1':id)}));
const byId=new Map(entries.map(e=>[e.id,e]));
let savedDone=read('cyberDone',[]);
let done=new Set(Array.isArray(savedDone)?savedDone.filter(id=>byId.has(id)):[]);
const requestedView=new URLSearchParams(location.search).get('view');
let view=['all','tools'].includes(requestedView)?requestedView:'home';
const hasPdf=e=>e.state!=='review-only';
function readerLink(e,page){return 'reader.html?file='+encodeURIComponent(e.file)+'&v=050'+(page?'&page='+page:'')}
function normalized(s){return String(s).normalize('NFKC').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').trim()}
function progress(){
  $('progress').innerHTML='<small>تقدمك على هذا الجهاز: '+done.size+' / '+entries.length+'</small><div class="bar" role="progressbar" aria-label="تقدم الدراسة" aria-valuemin="0" aria-valuemax="'+entries.length+'" aria-valuenow="'+done.size+'"><span style="width:'+(100*done.size/Math.max(entries.length,1))+'%"></span></div>';
}
function showStatus(e){return hasPdf(e)?'<span class="badge available">PDF متوفر</span>':'<span class="badge">مراجعة فقط</span>'}
function home(){
  const last=read('caLastRead',null);
  const entry=last&&entries.find(e=>e.file===last.file&&hasPdf(e));
  const page=entry&&Number.isSafeInteger(last.page)&&last.page>=1?last.page:null;
  const resume=page?'<article class="resume"><h2>كمّل من آخر صفحة</h2><p>'+esc(entry.title)+' · صفحة '+page+'</p><a class="study-link" href="'+readerLink(entry,page)+'">متابعة القراءة</a></article>':'';
    const latest=entries.slice(-3).reverse().map(e=>'<article class="recent"><div class="status-row">'+showStatus(e)+'</div><h3>'+esc(e.title)+'</h3>'+(hasPdf(e)?'<a class="ca-direct ca-primary" href="'+readerLink(e)+'">اقرأ المحاضرة</a>':e.id==='m3'?'<a class="ca-direct ca-primary" href="math-limits.html?v=040">افتح مراجعة النهايات</a>':'<button type="button" data-entry="'+e.id+'">افتح المراجعة</button>')+'</article>').join('');
  const cards=subjects.map(([id,marker,name,en])=>'<button type="button" class="card" data-view="'+id+'"><span class="symbol">'+esc(marker)+'</span><strong>'+esc(name)+'</strong><small>'+esc(en)+' · '+entries.filter(e=>e.subject===id).length+' محاضرة</small></button>').join('');
  return resume+'<h2 class="section-title" tabindex="-1">أحدث المحاضرات</h2><div class="home-grid">'+latest+'</div><h2 class="section-title">المواد الدراسية</h2><div class="home-grid">'+cards+'</div>';
}
function lecture(e){
  const {id,subject,title,source,file,pages,lesson}=e;
  const pdfPath='lectures/'+encodeURIComponent(file);
  const readButton=hasPdf(e)?'<a class="primary" href="'+readerLink(e)+'">اقرأ المحاضرة</a>':'';
  const reviewButton=id==='m3'?'<a class="primary ca-primary" href="math-limits.html?v=040">افتح مراجعة النهايات</a>':lesson?'<button type="button" data-open="review">راجع الملخّص</button>':'';
  const extras=hasPdf(e)?'<details><summary>خيارات ملف PDF</summary><div class="actions"><a class="action-link" href="'+pdfPath+'" target="_blank" rel="noopener">فتح PDF الأصلي</a><a class="action-link" href="'+pdfPath+'" download>تحميل PDF</a><a class="action-link" href="https://github.com/ufuq-official/cyber-academy/blob/main/'+pdfPath+'" target="_blank" rel="noopener noreferrer">نسخة GitHub ↗</a></div></details>':'<p class="muted">ملف PDF الأصلي غير منشور على الموقع.</p>';
  const code=(codeExamples[id]||[]).map((c,i)=>'<details><summary>مثال برمجي | '+esc(c[0])+'</summary><pre>'+esc(c[1])+'</pre><button type="button" data-copy="'+i+'">نسخ الكود</button><pre>'+esc(c[2])+'</pre></details>').join('');
  const review=lesson?'<details data-panel="review"><summary>ملخّص المحاضرة</summary><p>'+esc(lesson.summary)+'</p><ul>'+lesson.points.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul><pre>'+esc(lesson.example)+'</pre></details>':'';
  const quiz=lesson?'<details data-panel="quiz"><summary>سؤال تدريبي</summary><p>'+esc(lesson.question)+'</p><div class="options">'+lesson.options.map((o,i)=>'<button type="button" data-option="'+i+'">'+esc(o)+'</button>').join('')+'</div><p data-feedback aria-live="polite"></p><a class="ca-direct ca-secondary" href="study.html?v=060&amp;lecture='+encodeURIComponent(lesson.id)+'">تدريب هذه المحاضرة في مركز الدراسة</a></details>':'';
  return '<article class="lecture" id="lecture-'+id+'" data-lecture="'+id+'"><div class="status-row">'+showStatus(e)+'<small>'+esc(subjectMap.get(subject)[2])+(hasPdf(e)?' · '+pages+' صفحة / شريحة':'')+'</small></div><h3 tabindex="-1">'+esc(title)+'</h3><div class="muted source" dir="auto">'+esc(source)+'</div><div class="actions">'+readButton+reviewButton+(lesson?'<button type="button" data-open="quiz">اختبر نفسك</button>':'')+'</div>'+extras+code+review+quiz+'<button type="button" data-done aria-pressed="'+done.has(id)+'">'+doneText(id)+'</button></article>';
}
function doneText(id){return done.has(id)?'✓ تمت الدراسة · إلغاء':'تحديد كمكتمل'}
function render(){
  progress();
  const q=normalized($('search').value);
  const active=view;
  document.querySelectorAll('#ca-menu [data-view]').forEach(btn=>btn.setAttribute('aria-pressed',String(!q&&btn.dataset.view===active)));
  $('tools').hidden=active!=='tools'||!!q;
  if(!q&&active==='tools'){$('view').innerHTML='';$('search-status').textContent='';return}
  if(!q&&active==='home'){$('view').innerHTML=home();$('search-status').textContent='';return}
  const list=entries.filter(e=>{
    if(active!=='home'&&active!=='tools'&&active!=='all'&&e.subject!==active)return false;
    const hay=normalized([e.title,e.source,...subjectMap.get(e.subject).slice(2),e.lesson?.title,e.lesson?.summary,...(e.lesson?.points||[])].filter(Boolean).join(' '));
    return !q||q.split(/\s+/).every(word=>hay.includes(word));
  });
  const title=q?'نتائج البحث':subjectMap.get(active)?.[2]||'كل المحاضرات';
  $('search-status').textContent=q?list.length+' نتيجة':'';
  $('view').innerHTML=(subjectMap.has(active)?'<button class="back" type="button" data-view="home">الرجوع للرئيسية</button>':'')+'<h2 id="result-title" tabindex="-1">'+esc(title)+' <small>('+list.length+')</small></h2>'+(list.length?list.map(lecture).join(''):'<p>ما لقينا محاضرة مطابقة. جرّب كلمة ثانية أو ابحث في كل المحاضرات.</p>');
}
function activate(next,entry){
  view=next;$('search').value='';render();
  const heading=entry?$('lecture-'+entry)?.querySelector('h3'):$('result-title')||$('tools').querySelector('h2');
  if(view==='tools'&&heading)heading.tabIndex=-1;
  (view==='home'?$('view').querySelector('h2'):heading)?.focus();
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.view){activate(d.view);return}
  if(d.entry){const entry=byId.get(d.entry);if(entry)activate(entry.subject,entry.id);return}
  const card=b.closest('[data-lecture]');if(!card)return;
  const item=byId.get(card.dataset.lecture);if(!item)return;
  if(d.open){const panel=card.querySelector('[data-panel="'+d.open+'"]');if(panel){panel.open=true;panel.querySelector('summary').focus();panel.scrollIntoView({block:'nearest'})}return}
  if(Object.prototype.hasOwnProperty.call(d,'done')){if(done.has(item.id))done.delete(item.id);else done.add(item.id);save('cyberDone',[...done]);b.textContent=doneText(item.id);b.setAttribute('aria-pressed',String(done.has(item.id)));progress();return}
  if(Object.prototype.hasOwnProperty.call(d,'option')&&item.lesson){const l=item.lesson,correct=+d.option===l.answer;for(const option of b.parentElement.children)option.classList.remove('correct','wrong');b.classList.add(correct?'correct':'wrong');card.querySelector('[data-feedback]').textContent=(correct?'صحيح! ':'حاول مرة أخرى. ')+l.explanation;return}
  if(Object.prototype.hasOwnProperty.call(d,'copy')){try{await navigator.clipboard.writeText(codeExamples[item.id][+d.copy][1]);b.textContent='تم النسخ'}catch{b.textContent='حدد الكود وانسخه يدوياً'}}
});
$('search').addEventListener('input',render);
function convert(){const s=$('number').value.trim(),base=+$('base').value;const re={2:/^[01]+$/,8:/^[0-7]+$/,10:/^\d+$/,16:/^[0-9a-f]+$/i}[base];if(!re.test(s)||s.length>128){$('converted').textContent='أدخل عدداً صحيحاً صالحاً غير سالب';return}const n=BigInt(({2:'0b',8:'0o',10:'',16:'0x'})[base]+s);$('converted').textContent=[2,8,10,16].map(x=>({2:'BIN',8:'OCT',10:'DEC',16:'HEX'}[x])+': '+n.toString(x).toUpperCase()).join('\n')}
$('base').onchange=convert;$('number').oninput=convert;
let a=0,b=0;
function gates(){$('a').textContent='A = '+a;$('b').textContent='B = '+b;$('gates').textContent=['NOT A = '+(1-a),'AND = '+(a&b),'OR = '+(a|b),'XOR = '+(a^b),'NAND = '+(1-(a&b)),'NOR = '+(1-(a|b)),'XNOR = '+(1-(a^b))].join('\n')}
$('a').onclick=()=>{a=1-a;gates()};$('b').onclick=()=>{b=1-b;gates()};
$('catalog-count').textContent=subjects.length+' مواد دراسية · '+entries.length+' محاضرة ومراجعة';
$('print-page').onclick=()=>window.print();
function latinDigits(s){return s.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c<'۰'?1632:1776))).replace(/^−/,'-')}
function signed(){
 const x=latinDigits($('signed-value').value.trim()), w=Number($('signed-width').value), out=$('signed-result');
 if(!/^-?\d{1,12}$/.test(x)){out.textContent='أدخل عدداً صحيحاً.';return}
 const n=BigInt(x),half=1n<<BigInt(w-1),full=half*2n;
 if(n < -half || n >= half){out.textContent='المدى: '+(-half)+' إلى '+(half-1n);return}
 const bits=y=>y.toString(2).padStart(w,'0');
 if(n>=0n){out.textContent='Binary = '+bits(n);return}
 const mask=full-1n, flipped=(-n)^mask;
 out.textContent='|x|   = '+bits(-n)+'\nNOT   = '+bits(flipped)+'\n+ 1   = '+bits((flipped+1n)&mask);
}
function coding(){
 const x=latinDigits($('code-value').value.trim()),out=$('code-result');
 if(!/^\d{1,12}$/.test(x)){out.textContent='أدخل عدداً صحيحاً غير سالب (حتى 12 رقم).';return}
 const n=BigInt(x), binary=n.toString(2), gray=(n^(n>>1n)).toString(2).padStart(binary.length,'0');
 out.textContent='BCD    = '+x.split('').map(d=>Number(d).toString(2).padStart(4,'0')).join(' ')+'\nBinary = '+binary+'\nGray   = '+gray;
}
$('signed-value').oninput=signed;$('signed-width').onchange=signed;$('code-value').oninput=coding;
signed();coding();convert();gates();render();
window.addEventListener('pageshow',e=>{if(e.persisted&&view==='home'&&!$('search').value)render()});
