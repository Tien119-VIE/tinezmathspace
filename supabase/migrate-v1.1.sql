-- Existing v1.0 only. Preserves lessons, accounts and enrollments.
begin;
alter table public.courses drop constraint if exists courses_category_check;
alter table public.courses add constraint courses_category_check check(category in ('10','11','12','V-ACT','TONG-ON','LUYEN-DE','THUC-CHIEN','LY-12'));
insert into public.courses(id,title,category,description) values
('toan-11','Toán 11 · Hiểu sâu, nhớ lâu','11','Vững lượng giác, dãy số và hình học không gian. Hiểu bản chất, tự tin giải bài.'),
('toan-12','Toán 12 · Vững bước về đích','12','Nắm chắc kiến thức lớp 12, kết nối các chuyên đề và phát triển tư duy giải toán.'),
('toan-10','Toán 10 · Nền tảng vững vàng','10','Xây nền kiến thức THPT qua từng bài học, từng phương pháp và từng lần luyện tập.'),
('v-act','V-ACT · ĐGNL ĐHQG TP.HCM','V-ACT','Toán học, tư duy logic, suy luận khoa học, phân tích số liệu, Tiếng Anh và Tiếng Việt.'),
('tong-on-thptqg','Tổng ôn THPTQG · Hệ thống trọng tâm','TONG-ON','Kết nối kiến thức Toán, củng cố các dạng bài và lấp khoảng trống trước kỳ thi.'),
('luyen-de-thptqg','Luyện đề THPTQG · Rèn kỹ năng','LUYEN-DE','Luyện các bộ đề Toán, đối chiếu lời giải và cải thiện cách xử lý từng dạng câu hỏi.'),
('thuc-chien-thptqg','Thực chiến THPTQG · Sẵn sàng về đích','THUC-CHIEN','Thực hành đề tổng hợp môn Toán, rèn chiến thuật và phân bổ thời gian làm bài.'),
('ly-12','Vật lý 12 · Hiểu hiện tượng, vững bài tập','LY-12','Từ hiện tượng đến mô hình: vật lý nhiệt, khí lí tưởng, từ trường và vật lý hạt nhân.')
on conflict(id) do nothing;
update public.courses set title='V-ACT · ĐGNL ĐHQG TP.HCM',description='Toán học, tư duy logic, suy luận khoa học, phân tích số liệu, Tiếng Anh và Tiếng Việt.' where id='v-act';
commit;
