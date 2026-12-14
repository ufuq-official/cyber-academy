/* صفحة الجدول الأسبوعي: المحاضرة الحالية والتالية، تبويب لكل يوم على الجوال، وجدول كامل على الحاسوب. */
(function(){
'use strict';
const {esc,icon,DAY_NAMES,toMin,timeRange,scheduleStatus,untilText,sessionCard}=window.CA;
const $=id=>document.getElementById(id);
$('crumb-sep').outerHTML=icon('chevron-left');
$('term').textContent=scheduleInfo.term;
$('title').textContent=scheduleInfo.title;
$('campus').textContent=scheduleInfo.campus;
$('print').innerHTML=icon('printer')+'طباعة الجدول';
$('print').onclick=()=>window.print();

const days=scheduleInfo.days;
const byDay=d=>schedule.filter(s=>s.day===d).sort((a,b)=>toMin(a.start)-toMin(b.start));
let selected=null;

function stateOf(x,st){
  if(!st||x.day!==st.now.day)return '';
  if(st.current===x)return 'now';
  if(toMin(x.end)<=st.now.min)return 'past';
  if(st.next===x)return 'next';
  return '';
}
function dayWord(st){return st.nextOffset===1?'غداً ('+DAY_NAMES[st.next.day]+')':'يوم '+DAY_NAMES[st.next.day]}
function nowNext(st){
  const box=(x,label,sub,live)=>'<div class="now-box'+(live?' is-live':'')+'" data-subject="'+esc(x.subject)+'"><span class="label">'+label+'</span><b>'+esc(x.name)+'</b><small class="muted">'+sub+'</small></div>';
  let html='';
  if(st.current){const left=toMin(st.current.end)-st.now.min;html+=box(st.current,'المحاضرة الآن',timeRange(st.current.start,st.current.end)+' · <span class="ltr">'+esc(st.current.room)+'</span> · تنتهي '+untilText(left),true)}
  if(st.next){
    const when=st.nextOffset===0?untilText(toMin(st.next.start)-st.now.min):dayWord(st);
    html+=box(st.next,'المحاضرة التالية',when+' · '+timeRange(st.next.start,st.next.end)+' · <span class="ltr">'+esc(st.next.room)+'</span>',false);
  }
  if(!st.current&&!st.today.length)html='<div class="callout">'+icon('calendar-days')+'<p>لا توجد محاضرات اليوم ('+st.dayName+').'+(st.next?' أقرب محاضرة: <b>'+esc(st.next.name)+'</b> '+dayWord(st)+'، '+timeRange(st.next.start,st.next.end)+'.':'')+'</p></div>';
  else if(!st.current&&st.today.length&&!st.today.some(x=>toMin(x.end)>st.now.min))html='<div class="callout">'+icon('circle-check')+'<p>انتهت محاضرات اليوم.'+(st.next?' التالية: <b>'+esc(st.next.name)+'</b> '+dayWord(st)+'، '+timeRange(st.next.start,st.next.end)+'.':'')+'</p></div>';
  $('now').innerHTML=html;
}
function dayPanel(d,st){
  const list=byDay(d);
  if(scheduleInfo.offDays.includes(d))return '<div class="empty">'+icon('calendar-days')+'<p>يوم '+DAY_NAMES[d]+' عطلة، لا توجد محاضرات.</p></div>';
  return list.length?list.map(x=>sessionCard(x,stateOf(x,st))).join(''):'<div class="empty"><p>لا توجد محاضرات.</p></div>';
}
function tabs(st){
  $('day-tabs').innerHTML=days.map(d=>'<button type="button" class="tab" role="tab" id="day-'+d+'" aria-controls="day-panel" aria-selected="'+(d===selected)+'" tabindex="'+(d===selected?0:-1)+'" data-day="'+d+'">'+DAY_NAMES[d]+(d===st.now.day?' · اليوم':'')+'</button>').join('');
  $('day-panel').setAttribute('aria-labelledby','day-'+selected);
  $('day-panel').innerHTML=dayPanel(selected,st);
}
function week(st){
  const w=$('week');w.style.setProperty('--days',days.length);
  const startH=9,endH=15;
  let html='<div class="head" style="grid-column:1;grid-row:1">الوقت</div>';
  days.forEach((d,i)=>{html+='<div class="head'+(d===st.now.day?' is-today':'')+'" style="grid-column:'+(i+2)+';grid-row:1">'+DAY_NAMES[d]+'</div>'});
  for(let h=startH;h<endH;h++){html+='<div class="hour" style="grid-column:1;grid-row:'+(h-startH+2)+'">'+((h+11)%12+1)+':00 '+(h<12?'ص':'م')+'</div>'}
  days.forEach((d,i)=>{
    const col=i+2;
    if(d===st.now.day)html+='<div class="col-today" aria-hidden="true" style="grid-column:'+col+';grid-row:2 / '+(endH-startH+2)+'"></div>';
    if(scheduleInfo.offDays.includes(d)){html+='<div class="off" style="grid-column:'+col+';grid-row:2 / '+(endH-startH+2)+'">عطلة</div>';return}
    byDay(d).forEach(x=>{
      const r1=Math.floor(toMin(x.start)/60)-startH+2,r2=Math.ceil(toMin(x.end)/60)-startH+2;
      html+=sessionCard(x,stateOf(x,st)).replace(/^<(a|div) class="/,'<$1 style="grid-column:'+col+';grid-row:'+r1+' / '+r2+'" class="');
    });
  });
  w.innerHTML=html;
}
function render(){
  const st=scheduleStatus();
  if(selected===null)selected=days.includes(st.now.day)?st.now.day:(st.next?st.next.day:days[0]);
  nowNext(st);tabs(st);week(st);
}
$('day-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(b){selected=+b.dataset.day;render()}});
$('day-tabs').addEventListener('keydown',e=>{
  const map={ArrowLeft:1,ArrowRight:-1};if(!(e.key in map))return;e.preventDefault();
  const i=days.indexOf(selected);selected=days[(i+map[e.key]+days.length)%days.length];render();$('day-'+selected).focus();
});
render();
setInterval(render,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
})();
