(function(){
'use strict';
const d=document, dialog=d.getElementById('ca-menu'), trigger=d.getElementById('ca-menu-open');
if(!dialog||!trigger)return;
const theme=d.getElementById('ca-theme'), accent=d.getElementById('ca-accent'), font=d.getElementById('ca-font'), home=d.body.dataset.page==='home';
const get=(key,fallback)=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
const set=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
const legacy=home?(get('caTheme','light')==='dark'?'light':'dark'):'light';
const allowed=(select,value,fallback)=>Array.from(select.options).some(o=>o.value===value)?value:fallback;
function apply(){
 theme.value=allowed(theme,get('caUiTheme',legacy),legacy);
 accent.value=allowed(accent,get('caUiAccent','default'),'default');
 font.value=allowed(font,get('caUiFont','100'),'100');
 const dark=theme.value==='system'?matchMedia('(prefers-color-scheme: dark)').matches:theme.value==='dark';
 d.body.classList.toggle('light',home&&!dark);
 d.body.classList.toggle('dark',!home&&dark);
 d.body.dataset.accent=accent.value;
 d.documentElement.style.fontSize=font.value+'%';
 d.documentElement.style.colorScheme=dark?'dark':'light';
}
for(const [element,key] of [[theme,'caUiTheme'],[accent,'caUiAccent'],[font,'caUiFont']]){
 element.addEventListener('change',()=>{set(key,element.value);apply()});
}
const media=matchMedia('(prefers-color-scheme: dark)');
if(media.addEventListener)media.addEventListener('change',apply);
window.addEventListener('pageshow',apply);
trigger.addEventListener('click',()=>{if(dialog.open)return;dialog.showModal();trigger.setAttribute('aria-expanded','true')});
d.getElementById('ca-menu-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>trigger.setAttribute('aria-expanded','false'));
dialog.querySelectorAll('[data-view], a').forEach(el=>el.addEventListener('click',()=>dialog.close()));
apply();
})();
