/* يُحمَّل في <head> قبل رسم الصفحة لتطبيق المظهر المحفوظ ومنع وميض الألوان. */
(function(){
  var d=document.documentElement;
  function get(k,f){try{var v=localStorage.getItem(k);return v===null?f:v}catch(e){return f}}
  var pref=get('caUiTheme','system');
  if(['light','dark','system'].indexOf(pref)<0)pref='system';
  var dark=pref==='dark'||(pref==='system'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);
  d.dataset.themePref=pref;
  d.dataset.theme=dark?'dark':'light';
  var accent=get('caUiAccent','default');
  d.dataset.accent=['default','violet','amber'].indexOf(accent)>=0?accent:'default';
  var font=get('caUiFont','100');
  d.style.fontSize=(['90','100','115','130'].indexOf(font)>=0?font:'100')+'%';
})();
