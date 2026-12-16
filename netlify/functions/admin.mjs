import crypto from 'node:crypto';
import {authorize,body,checked,fail,response,errorResponse} from './lib/auth.mjs';
import {categories} from '../../shared/catalog.mjs';
import {validateContent} from '../../shared/content.mjs';

function validateExamPayload(raw) {
  if (!raw || typeof raw !== 'object') throw fail('Dữ liệu đề thi không hợp lệ.');
  const title = String(raw.title || '').trim();
  if (!title || title.length > 200) throw fail('Tên đề thi là bắt buộc (tối đa 200 ký tự).');
  const course_id = String(raw.course_id || '').trim();
  if (!/^[a-z0-9-]{1,80}$/.test(course_id)) throw fail('Khóa học của đề thi không hợp lệ.');
  const preset = raw.preset === 'vact' ? 'vact' : raw.preset === 'thptqg' ? 'thptqg' : '';
  if (!preset) throw fail('Cấu trúc đề thi không hợp lệ (chỉ hỗ trợ THPTQG hoặc V-ACT).');
  const duration_minutes = Math.round(Number(raw.durationMinutes ?? raw.duration_minutes ?? 90));
  if (!Number.isFinite(duration_minutes) || duration_minutes < 5 || duration_minutes > 360) {
    throw fail('Thời gian làm bài phải từ 5 đến 360 phút.');
  }
  if (!Array.isArray(raw.questions) || raw.questions.length === 0) {
    throw fail('Đề thi phải có ít nhất 1 câu hỏi.');
  }
  const source_mode = raw.sourceMode === 'pdf' || raw.source_mode === 'pdf' ? 'pdf' : 'latex';
  const idRaw = String(raw.id || '').trim();
  const id = /^[a-zA-Z0-9_-]{3,120}$/.test(idRaw) ? idRaw : `exam-${crypto.randomUUID()}`;
  return {
    id,
    course_id,
    title,
    subtitle: String(raw.subtitle || '').trim().slice(0, 300),
    preset,
    duration_minutes,
    scoring: raw.scoring && typeof raw.scoring === 'object' ? raw.scoring : {},
    questions: raw.questions,
    pdf_pages: Array.isArray(raw.pdfPages ?? raw.pdf_pages) ? (raw.pdfPages ?? raw.pdf_pages) : [],
    source_mode,
    raw_latex: typeof (raw.rawLatex ?? raw.raw_latex) === 'string' ? (raw.rawLatex ?? raw.raw_latex) : '',
    published: raw.published !== false,
  };
}

export default async request=>{try{
 const {db,user}=await authorize(request),b=await body(request);let result={ok:true};
 if(b.action==='createUser'){
  if(typeof b.email!=='string'||typeof b.password!=='string'||b.password.length<6)throw fail('Email và mật khẩu ít nhất 6 ký tự là bắt buộc.');
  const data=checked(await db.auth.admin.createUser({email:b.email,password:b.password,email_confirm:true,user_metadata:{display_name:String(b.name||'')}}));result={id:data.user.id};
 }else if(['lockUser','resetPassword'].includes(b.action)){
  if(b.id===user.id)throw fail('Không tự khóa hoặc reset tại đây. Dùng mục tài khoản.');
  const target=checked(await db.from('profiles').select('role').eq('id',b.id).single());if(target.role==='admin')throw fail('Quản trị viên khác phải được xử lý trong Supabase.',403);
  if(b.action==='lockUser'){
   if(typeof b.active!=='boolean')throw fail('Trạng thái không hợp lệ.');
   // RLS checks this on each request, including existing access tokens.
   checked(await db.from('profiles').update({active:b.active}).eq('id',b.id));
   checked(await db.auth.admin.updateUserById(b.id,{ban_duration:b.active?'none':'876000h'}));
  }else{if(typeof b.password!=='string'||b.password.length<6)throw fail('Mật khẩu ít nhất 6 ký tự.');checked(await db.auth.admin.updateUserById(b.id,{password:b.password}));}
 }else if(b.action==='enroll'){
  if(!Array.isArray(b.courses)||b.courses.some(x=>typeof x!=='string'))throw fail('Danh sách khóa không hợp lệ.');
  checked(await db.rpc('set_enrollments',{uid:b.id,course_ids:[...new Set(b.courses)]}));
 }else if(b.action==='saveCourse'){
  if(!/^[a-z0-9-]{1,80}$/.test(b.id)||!b.title?.trim()||!categories.includes(b.category))throw fail('Thông tin khóa chưa hợp lệ.');
  checked(await db.from('courses').upsert({id:b.id,title:b.title,category:b.category,description:String(b.description||'')}));
 }else if(b.action==='deleteCourse'){checked(await db.from('courses').delete().eq('id',b.id));
 }else if(b.action==='saveLesson'){
  const content=validateContent(b.content);if(!Number.isInteger(b.position))throw fail('Thứ tự phải là số nguyên.');
  if(b.id){const old=checked(await db.from('lessons').select('*').eq('id',b.id).single());checked(await db.from('lessons').update(old.source==='sheet'?{override:content,updated_at:new Date().toISOString()}:{content,course_id:b.course_id,position:b.position,updated_at:new Date().toISOString()}).eq('id',b.id));}
  else result=checked(await db.from('lessons').insert({course_id:b.course_id,position:b.position,content}).select().single());
 }else if(b.action==='clearOverride'){checked(await db.from('lessons').update({override:null}).eq('id',b.id).eq('source','sheet'));
 }else if(b.action==='deleteLesson'){
  const old=checked(await db.from('lessons').select('source').eq('id',b.id).single());if(old.source==='sheet')throw fail('Bài từ Sheet: đặt Xuất bản = FALSE tại Sheet hoặc tắt xuất bản trong bản ghi đè.');
  checked(await db.from('lessons').delete().eq('id',b.id));
 }else if(b.action==='saveExam'){
  const payload=validateExamPayload(b.exam);
  const now=new Date().toISOString();
  const existingRes=await db.from('exams').select('id').eq('id',payload.id).maybeSingle();
  if(existingRes.error)throw existingRes.error;
  let saved;
  if(existingRes.data){
   saved=checked(await db.from('exams').update({...payload,updated_at:now}).eq('id',payload.id).select().single());
  }else{
   saved=checked(await db.from('exams').insert({...payload,created_by:user.id,created_at:now,updated_at:now}).select().single());
  }
  result={ok:true,id:saved.id,exam:saved};
 }else if(b.action==='deleteExam'){
  if(typeof b.id!=='string'||!b.id.trim())throw fail('Mã đề thi không hợp lệ.');
  checked(await db.from('exams').delete().eq('id',b.id.trim()));
  result={ok:true,id:b.id.trim()};
 }else throw fail('Thao tác không hỗ trợ.');
 checked(await db.from('audit_log').insert({actor:user.id,action:b.action,target:b.id||result.id||null}));return response(result);
}catch(e){return errorResponse(e)}};
