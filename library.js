'use strict';
/*
 * فهرس المواد والمحاضرات.
 * - subjects: المواد الدراسية (icon من assets/icons.js).
 * - library: المحاضرات بالترتيب. file هو اسم ملف PDF داخل مجلد lectures/.
 *   ضع pdf:false لمحاضرة ملفها غير منشور (مراجعة فقط)، و review لرابط صفحة مراجعة مستقلة.
 *   lesson: معرّف الملخص في lessons.js إذا كان مختلفاً عن معرّف المحاضرة.
 *   posted: تاريخ نشر المحاضرة في كروب المادة (YYYY-MM-DD). يرتّب «أحدث المحاضرات» ويُظهر شارة «جديدة» لثلاثة أيام.
 */
const subjects=[
  {id:'security',code:'01',icon:'shield-check',name:'أمن البيانات',en:'Data Security Principles',teacher:'Dr Ahssan Ahmed'},
  {id:'cpp',code:'02',icon:'code-xml',name:'البرمجة',en:'Programming Fundamentals I (C++)',teacher:'M.Sc. Mohamed Qasim Mohamed'},
  {id:'logic',code:'03',icon:'binary',name:'المنطق الرقمي',en:'Digital Logic',teacher:'Asst. Prof. Dr. Muhannad Kamil'},
  {id:'computer',code:'04',icon:'cpu',name:'تركيب الحاسوب',en:'Computer Organization',teacher:'MSc Sadrodin Mohammad'},
  {id:'math',code:'05',icon:'sigma',name:'الرياضيات',en:'Mathematics · Calculus I',teacher:'MSc Abrar Ali'}
];

const library=[
  {id:'s1',posted:'2026-12-12',subject:'security',no:'المحاضرة 1',title:'مدخل إلى مبادئ أمن البيانات',source:'Data Security Principles — Lecture 1: Course Introduction and Overview',file:'01.pdf',pages:11},
  {id:'s2',posted:'2026-12-12',subject:'security',no:'المحاضرة 2',title:'مقدمة في مبادئ أمن البيانات',source:'Lecture 2 — Introduction to Data Security Principles',file:'02.pdf',pages:17},
  {id:'p1',subject:'cpp',no:'المحاضرة 2 · الأسبوع 1',title:'حل المشكلات',source:'IT104 · Lecture 2 · Week 1 — Problem Solving',file:'03.pdf',pages:37},
  {id:'p2',subject:'cpp',no:'المختبر 1',title:'المختبر الأول: أول برامج C++',source:'IT104 · Lab 1 — Your First C++ Programs',file:'04.pdf',pages:24},
  {id:'p3',posted:'2026-12-10',subject:'cpp',no:'المختبر 2',title:'المختبر الثاني: Flowgorithm',source:'IT104 · Lab 2 — Flowcharts with Flowgorithm',file:'05.pdf',pages:30},
  {id:'p4',posted:'2026-12-12',subject:'cpp',no:'المحاضرة 3 · الأسبوعان 2–3',title:'من الخوارزمية إلى C++',source:'IT104 · Lecture 3 · Weeks 2–3 — From Algorithm to C++',file:'06.pdf',pages:41},
  {id:'p5',posted:'2026-12-15',subject:'cpp',no:'المختبر 4',title:'المختبر الرابع: العوامل والتعابير',source:'IT104 · Lab 4 — Operators & Expressions',file:'18.pdf',pages:36},
  {id:'l1',posted:'2026-12-10',subject:'logic',no:'المحاضرة 1',title:'أنظمة الأعداد — المحاضرة الأولى',source:'Digital Logic · Lecture One — Numbers Systems',file:'07.pdf',pages:15},
  {id:'l1b',subject:'logic',no:'المحاضرة 1 · نظري',title:'أنظمة الأعداد — النظري',source:'Digital Logic · Lecture 1 (Theory) — Number System',file:'08.pdf',pages:21,lesson:'l1'},
  {id:'l2',posted:'2026-12-10',subject:'logic',no:'المحاضرة 2',title:'المتممات والأعداد الموقعة',source:'Digital Logic · Lecture Two — 1’s and 2’s Complements',file:'09.pdf',pages:22},
  {id:'l3',posted:'2026-12-10',subject:'logic',no:'المحاضرة 3',title:'الترميز الرقمي BCD و Gray',source:'Digital Logic · Lecture Three — Binary Coded Decimal (BCD)',file:'10.pdf',pages:13},
  {id:'l4',posted:'2026-12-10',subject:'logic',no:'المحاضرة 4',title:'البوابات المنطقية',source:'Digital Logic · Lecture Four — Logic Gates',file:'11.pdf',pages:25},
  {id:'c1',posted:'2026-12-06',subject:'computer',no:'الأسبوع 1',title:'مقدمة إلى الحاسوب',source:'Computer Organization — Week 1: Introduction to Computers',file:'12.pdf',pages:7},
  {id:'c2',posted:'2026-12-06',subject:'computer',no:'الأسبوع 2',title:'بنية الحاسوب',source:'Computer Organization — Week 2: Computer Structure',file:'13.pdf',pages:9},
  {id:'c3',posted:'2026-12-08',subject:'computer',no:'الأسبوع 3',title:'تمثيل البيانات',source:'Computer Organization — Week 3: Data Representation I',file:'14.pdf',pages:11},
  {id:'m1',posted:'2026-12-01',subject:'math',no:'المحاضرة 1',title:'الأعداد والمجموعات والدوال',source:'Calculus 1 · Lect. 1 — Numbers and Sets',file:'15.pdf',pages:22},
  {id:'m2',posted:'2026-12-06',subject:'math',no:'المحاضرة 2',title:'أنظمة الأعداد في الرياضيات',source:'Mathematics · Lecture 2 — Number Systems',file:'16.pdf',pages:25,teacher:'MSc. Abrar Ali'},
  {id:'m3',posted:'2026-12-14',subject:'math',no:'المحاضرة 3',title:'النهايات (Limits)',source:'Mathematics · Lecture 3 — Limits',file:'17.pdf',pages:18,teacher:'MSc. Abrar Ali',pdf:false,review:'math-limits.html'}
];

const codeExamples={
p2:[['Hello World — ص 7','#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Hello, World!" << endl;\n    return 0;\n}','Hello, World!'],['Many items — ص 11','#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Name: " << "Ali" << endl;\n    cout << "Stage: " << 1 << endl;\n    cout << "One" << " " << "Two" << " " << "Three" << endl;\n    cout << "Line A" << endl << "Line B" << endl;\n    return 0;\n}','Name: Ali\nStage: 1\nOne Two Three\nLine A\nLine B'],['Escape sequences — ص 13','cout << "A\\nB";\ncout << "Ali\\t19";\ncout << "\\"Hi\\"";\ncout << "C:\\\\Lab";','أجزاء تعليمية توضع داخل main.']],
p3:[['Example 1 — ص 12','#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Hello, IT students!" << endl;\n    cout << "Welcome to Lab 2" << endl;\n    return 0;\n}','Hello, IT students!\nWelcome to Lab 2'],['مساحة المستطيل — مثال إضافي مبني على ص 3 و8','#include <iostream>\nusing namespace std;\nint main() {\n    double length, width;\n    cin >> length >> width;\n    cout << "Area = " << length * width << endl;\n    return 0;\n}','Input: 4 5\nOutput: Area = 20']],
p5:[['Example 1: نفس القسمة بأنواع مختلفة — ص 10','#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << 7 / 2 << endl;       // int / int\n    cout << 7.0 / 2 << endl;     // double / int\n    cout << 7 / 2.0 << endl;     // int / double\n    cout << 7.0 / 2.0 << endl;   // double / double\n    return 0;\n}','3\n3.5\n3.5\n3.5'],['Example 2: تفكيك عدد من 3 مراتب — ص 14','#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cout << "3-digit number: ";\n    cin >> n;\n\n    cout << "Hundreds: " << n / 100 << endl;\n    cout << "Tens: " << (n / 10) % 10 << endl;\n    cout << "Ones: " << n % 10 << endl;\n    cout << "Even/odd: " << n % 2 << endl;\n    return 0;\n}','3-digit number: 472\nHundreds: 4\nTens: 7\nOnes: 2\nEven/odd: 0']]};
