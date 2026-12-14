const library=[
['s1','security','مدخل إلى مبادئ أمن البيانات','CyberSecurity 1 sem 1 lecture 1.pdf','01.pdf',11],
['s2','security','مقدمة في مبادئ أمن البيانات','CyberSecurity 1 sem 1 lecture 2.pdf','02.pdf',17],
['p1','cpp','حل المشكلات','IT104_Week_01_Problem_Solving.pptx','03.pdf',37],
['p2','cpp','المختبر الأول: أول برامج C++','IT104_Lab_01_First_Programs (1) - Copy.pdf','04.pdf',24],
['p3','cpp','المختبر الثاني: Flowgorithm','IT104_Lab_02_Flowcharts_Flowgorithm (4)(1).pdf','05.pdf',30],
['p4','cpp','من الخوارزمية إلى C++','IT104_Lecture_03_From_Algorithm_to_CPP (1).pptx','06.pdf',41],
['l1','logic','أنظمة الأعداد — المحاضرة الأولى','Lecture_1_NumbersSys.pptx','07.pdf',15],
['l1b','logic','أنظمة الأعداد — النظري','lecture1.pdf','08.pdf',21],
['l2','logic','المتممات والأعداد الموقعة','Lecture_2.pptx','09.pdf',22],
['l3','logic','الترميز الرقمي BCD و Gray','Lecture_3.pptx','10.pdf',13],
['l4','logic','البوابات المنطقية','Lecture_4_LogicGates.pptx','11.pdf',25],
['c1','computer','مقدمة إلى الحاسوب','Computer_Organization_—_Week_1_Lecture_Notes_Introduction_to_Computers.pdf','12.pdf',7],
['c2','computer','بنية الحاسوب','Computer_Organization_—_Week_2_Lecture_Notes_Computer_Structure.pdf','13.pdf',9],
['c3','computer','تمثيل البيانات','Computer_Organization_—_Week_3_Lecture_Notes_Data_Representation.pdf','14.pdf',11],
['m1','math','Calculus 1 — المحاضرة الأولى','Lecture_1_قسم cyber (1).pdf','15.pdf',22],
['m2','math','أنظمة الأعداد في الرياضيات','محاضرة_الثانية2cyber.pdf','16.pdf',25]];
const codeExamples={
p2:[['Hello World — ص 7','#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Hello, World!" << endl;\n    return 0;\n}','Hello, World!'],['Many items — ص 11','#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Name: " << "Ali" << endl;\n    cout << "Stage: " << 1 << endl;\n    cout << "One" << " " << "Two" << " " << "Three" << endl;\n    cout << "Line A" << endl << "Line B" << endl;\n    return 0;\n}','Name: Ali\nStage: 1\nOne Two Three\nLine A\nLine B'],['Escape sequences — ص 13','cout << "A\\nB";\ncout << "Ali\\t19";\ncout << "\\"Hi\\"";\ncout << "C:\\\\Lab";','أجزاء تعليمية توضع داخل main.']],
p3:[['Example 1 — ص 12','#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Hello, IT students!" << endl;\n    cout << "Welcome to Lab 2" << endl;\n    return 0;\n}','Hello, IT students!\nWelcome to Lab 2'],['مساحة المستطيل — مثال إضافي مبني على ص 3 و8','#include <iostream>\nusing namespace std;\nint main() {\n    double length, width;\n    cin >> length >> width;\n    cout << "Area = " << length * width << endl;\n    return 0;\n}','Input: 4 5\nOutput: Area = 20']]};

// Lecture 3: source PDF is named 17.pdf in lectures/ when uploaded.
library.push(["m3","math","النهايات — المحاضرة الثالثة (Limits)","محاضرة CYBER 3.pdf","17.pdf",18,"review-only"]);
