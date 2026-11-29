import {starterCourses} from '../shared/catalog.mjs';
export const demoCourses=starterCourses;
const sampleTitles={
 'toan-11':['Hàm số lượng giác','Cấp số cộng & cấp số nhân','Mẫu số liệu ghép nhóm','Hình học không gian'],
 'toan-12':['Khảo sát hàm số','Nguyên hàm & tích phân','Hệ tọa độ Oxyz'],
 'toan-10':['Mệnh đề và tập hợp','Hàm số bậc hai','Vectơ và ứng dụng'],
 'v-act':['Toán học · Tư duy định lượng','Tư duy logic · Tìm quy luật','Suy luận khoa học · Đọc thông tin thí nghiệm','Phân tích số liệu · Đọc bảng và biểu đồ','Tiếng Anh · Đọc hiểu','Tiếng Việt · Đọc hiểu và sử dụng ngôn ngữ'],
 'tong-on-thptqg':['Hệ thống kiến thức hàm số','Tổng ôn hình học tọa độ','Kết nối các chuyên đề'],
 'luyen-de-thptqg':['Đề luyện tập số 01','Phân tích lời giải đề 01','Đề luyện tập số 02'],
 'thuc-chien-thptqg':['Chiến thuật phân bổ thời gian','Thực hành đề tổng hợp số 01','Rà soát lỗi và củng cố kiến thức'],
 'ly-12':['Vật lý nhiệt · Nội năng','Khí lí tưởng · Các định luật chất khí','Từ trường · Lực từ','Vật lý hạt nhân · Năng lượng liên kết']
};
export const demoLessons=Object.entries(sampleTitles).flatMap(([course_id,titles])=>titles.map((title,i)=>({id:'demo-'+course_id+'-'+i,course_id,source:'manual',position:i,content:{title:'Buổi '+(i+1)+': '+title,status:i===0?'Đã có bài':i===1?'Đang cập nhật':'Chưa có bài',published:true,notes:'Đây là bài minh họa bố cục, chưa phải nội dung khóa học thật. Thầy sẽ bổ sung video, handout và bài tập khi khóa học được mở. Hãy thử ghi chú và đánh dấu hoàn thành để trải nghiệm giao diện.',scheduled_at:null,due_at:null,resources:[]}})));
