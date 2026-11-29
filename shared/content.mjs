export const kinds={record:'Video bài giảng',handout:'Tài liệu / Handout',exercise:'Bài tập & đáp án',handwritten:'File chép tay',homework:'Bài tập về nhà',answer:'Đáp án BTVN',azota:'BTVN Azota',meet:'Google Meet'};
export function safeUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}}
export function embedUrl(value,kind='record'){
 const s=safeUrl(value);if(!s)return null;const u=new URL(s);let id;
 if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname))id=u.searchParams.get('v')||u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1];
 if(u.hostname==='youtu.be')id=u.pathname.slice(1);
 if(id&&/^[\w-]{11}$/.test(id))return `https://www.youtube-nocookie.com/embed/${id}`;
 if(u.hostname==='drive.google.com'){id=u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1]||u.searchParams.get('id');if(id&&/^[\w-]+$/.test(id))return `https://drive.google.com/file/d/${id}/preview`}
 if(kind==='azota'&&(u.hostname==='azota.vn'||u.hostname.endsWith('.azota.vn')))return s;
 return null;
}
export function validateContent(c){
 if(!c||typeof c.title!=='string'||!c.title.trim()||c.title.length>300)throw Error('Tiêu đề phải có 1–300 ký tự.');
 if(!['Đã có bài','Đang cập nhật','Chưa có bài'].includes(c.status))throw Error('Trạng thái không hợp lệ.');
 if(typeof c.published!=='boolean')throw Error('Xuất bản phải là true/false.');
 for(const k of ['scheduled_at','due_at'])if(c[k]&&(!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(c[k])||!Number.isFinite(Date.parse(c[k]))))throw Error('Ngày giờ phải là ISO hợp lệ có múi giờ.');
 if(!Array.isArray(c.resources)||c.resources.length>60)throw Error('Tối đa 60 tài nguyên.');
 for(const r of c.resources)if(!kinds[r.kind]||!safeUrl(r.url)||typeof r.label!=='string')throw Error('Tài nguyên cần loại, tên và link HTTPS hợp lệ.');
 return {title:c.title.trim(),status:c.status,published:c.published,notes:String(c.notes||'').slice(0,20000),scheduled_at:c.scheduled_at||null,due_at:c.due_at||null,resources:c.resources.map(r=>({kind:r.kind,label:r.label.slice(0,200),url:safeUrl(r.url)}))};
}
export const effectiveLesson=l=>({...l,...(l.source==='sheet'&&l.override?l.override:l.content)});
