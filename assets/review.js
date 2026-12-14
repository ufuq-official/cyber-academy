/* صفحة المراجعة: زر الطباعة وتمييز المادة في القائمة. */
(function(){
'use strict';
const p=document.getElementById('print');if(p)p.addEventListener('click',()=>window.print());
window.CA.setActive('lecture:m3:math');
})();
