'use strict';
/*
 * الجدول الأسبوعي — قسم الأمن السيبراني، المرحلة الأولى، الفصل الأول 2026–2027.
 * المصدر: جدول المحاضرات الأسبوعي الرسمي (جامعة وارث الأنبياء، مجمع النقيب، كربلاء).
 * day: 6 السبت، 0 الأحد، 1 الاثنين، 2 الثلاثاء، 3 الأربعاء (بترقيم JavaScript لأيام الأسبوع).
 * start/end بصيغة 24 ساعة. subject: معرّف المادة في library.js إن وُجد.
 * type: 'TH' قاعة نظرية، 'Lab' مختبر.
 */
const scheduleInfo={
  title:'الجدول الأسبوعي للمحاضرات',
  term:'المرحلة الأولى · الفصل الأول · \u20662026–2027\u2069',
  campus:'مجمع النقيب · كربلاء · الدوام 8:00 صباحاً – 3:00 مساءً',
  days:[6,0,1,2,3],
  offDays:[3],
  slots:[['09:00','11:00'],['11:00','13:00'],['13:00','15:00']]
};
const schedule=[
  {day:6,start:'09:00',end:'11:00',subject:'cpp',name:'البرمجة',en:'Programming Fundamentals 1',teacher:'MSc Mohamed Qasim',room:'TH 02-C-31',type:'TH'},
  {day:6,start:'11:00',end:'13:00',subject:'logic',name:'المنطق الرقمي',en:'Digital Logic',teacher:'Dr Muhannad Kamel',room:'TH 02-C-31',type:'TH'},
  {day:6,start:'13:00',end:'15:00',subject:'security',name:'أمن البيانات',en:'Data Security Principles',teacher:'Dr Ahssan Ahmed',room:'TH 02-C-31',type:'TH'},
  {day:0,start:'09:00',end:'11:00',subject:'computer',name:'تركيب الحاسوب',en:'Computer Organization',teacher:'MSc Sadrodin Mohammad',room:'Lab 204',type:'Lab'},
  {day:0,start:'11:00',end:'13:00',subject:'arabic',name:'اللغة العربية 1',en:'Arabic Language I',teacher:'Dr Ayad Karam',room:'TH 02-C-31',type:'TH'},
  {day:1,start:'09:00',end:'12:00',subject:'math',name:'الرياضيات',en:'Calculus I',teacher:'MSc Abrar Ali',room:'TH 02-C-31',type:'TH'},
  {day:1,start:'12:00',end:'15:00',subject:'cpp',name:'البرمجة',en:'Programming Fundamentals 1',teacher:'MSc Mohamed Qasim',room:'Lab 204',type:'Lab'},
  {day:2,start:'09:00',end:'11:00',subject:'logic',name:'المنطق الرقمي',en:'Digital Logic',teacher:'Dr Muhannad Kamel',room:'Lab 204',type:'Lab'},
  {day:2,start:'11:00',end:'13:00',subject:'computer',name:'تركيب الحاسوب',en:'Computer Organization',teacher:'MSc Sadrodin Mohammad',room:'TH 02-C-32',type:'TH'}
];
