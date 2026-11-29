export const categoryLabels={'10':'Toán 10','11':'Toán 11','12':'Toán 12','V-ACT':'V-ACT · ĐGNL','TONG-ON':'Tổng ôn THPTQG','LUYEN-DE':'Luyện đề THPTQG','THUC-CHIEN':'Thực chiến THPTQG','LY-12':'Vật lý 12'};
export const categories=Object.keys(categoryLabels);
export const themes={
 '10':{color:'#7546ca',soft:'#f3edff',deep:'#49257f',symbol:'ƒ(x)',label:'NỀN TẢNG THPT',cover:'TOÁN 10',topics:['Mệnh đề & tập hợp','Hàm số','Vectơ','Xác suất']},
 '11':{color:'#245bd6',soft:'#eaf1ff',deep:'#14368b',symbol:'sin α',label:'VỮNG KIẾN THỨC',cover:'TOÁN 11',topics:['Lượng giác','Dãy số','Hình học không gian','Thống kê']},
 '12':{color:'#087f72',soft:'#e4f8f1',deep:'#07574f',symbol:'∫',label:'CHINH PHỤC ĐÍCH ĐẾN',cover:'TOÁN 12',topics:['Hàm số','Nguyên hàm & tích phân','Oxyz','Xác suất']},
 'V-ACT':{color:'#b65b13',soft:'#fff2df',deep:'#77380e',symbol:'V-ACT',label:'ĐGNL · ĐHQG TP.HCM',cover:'ĐÁNH GIÁ NĂNG LỰC',topics:['Toán học','Tư duy logic','Suy luận khoa học','Phân tích số liệu','Tiếng Anh','Tiếng Việt']},
 'TONG-ON':{color:'#126db0',soft:'#e5f3ff',deep:'#124976',symbol:'Σ',label:'TOÁN · THPTQG',cover:'TỔNG ÔN',topics:['Hệ thống kiến thức','Chuyên đề trọng tâm','Phương pháp giải']},
 'LUYEN-DE':{color:'#a53f76',soft:'#ffedf5',deep:'#70264f',symbol:'✓',label:'TOÁN · THPTQG',cover:'LUYỆN ĐỀ',topics:['Bộ đề luyện tập','Lời giải chi tiết','Rút kinh nghiệm']},
 'THUC-CHIEN':{color:'#b74c27',soft:'#fff0e7',deep:'#813418',symbol:'↗',label:'TOÁN · THPTQG',cover:'THỰC CHIẾN',topics:['Đề tổng hợp','Chiến thuật làm bài','Phân bổ thời gian']},
 'LY-12':{color:'#5050be',soft:'#eeeeff',deep:'#33337e',symbol:'λ',label:'KHOA HỌC TỰ NHIÊN',cover:'VẬT LÝ 12',topics:['Vật lý nhiệt','Khí lí tưởng','Từ trường','Vật lý hạt nhân']}
};
export const themeFor=category=>themes[category]||themes['11'];
export const themeStyle=category=>{const t=themeFor(category);return {'--course-color':t.color,'--course-soft':t.soft,'--course-deep':t.deep}};
export const starterCourses=[
 {id:'toan-11',title:'Toán 11 · Hiểu sâu, nhớ lâu',category:'11',description:'Vững lượng giác, dãy số và hình học không gian. Hiểu bản chất, tự tin giải bài.'},
 {id:'toan-12',title:'Toán 12 · Vững bước về đích',category:'12',description:'Nắm chắc kiến thức lớp 12, kết nối các chuyên đề và phát triển tư duy giải toán.'},
 {id:'toan-10',title:'Toán 10 · Nền tảng vững vàng',category:'10',description:'Xây nền kiến thức THPT qua từng bài học, từng phương pháp và từng lần luyện tập.'},
 {id:'v-act',title:'V-ACT · ĐGNL ĐHQG TP.HCM',category:'V-ACT',description:'Toán học, tư duy logic, suy luận khoa học, phân tích số liệu, Tiếng Anh và Tiếng Việt.'},
 {id:'tong-on-thptqg',title:'Tổng ôn THPTQG · Hệ thống trọng tâm',category:'TONG-ON',description:'Kết nối kiến thức Toán, củng cố các dạng bài và lấp khoảng trống trước kỳ thi.'},
 {id:'luyen-de-thptqg',title:'Luyện đề THPTQG · Rèn kỹ năng',category:'LUYEN-DE',description:'Luyện các bộ đề Toán, đối chiếu lời giải và cải thiện cách xử lý từng dạng câu hỏi.'},
 {id:'thuc-chien-thptqg',title:'Thực chiến THPTQG · Sẵn sàng về đích',category:'THUC-CHIEN',description:'Thực hành đề tổng hợp môn Toán, rèn chiến thuật và phân bổ thời gian làm bài.'},
 {id:'ly-12',title:'Vật lý 12 · Hiểu hiện tượng, vững bài tập',category:'LY-12',description:'Từ hiện tượng đến mô hình: vật lý nhiệt, khí lí tưởng, từ trường và vật lý hạt nhân.'}
];
