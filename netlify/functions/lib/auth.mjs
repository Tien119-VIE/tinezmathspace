import {createClient} from '@supabase/supabase-js';
export const fail=(message,status=400)=>Object.assign(new Error(message),{status});
export const checked=({data,error})=>{if(error)throw fail(error.message);return data};
export function service(){if(!process.env.SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY)throw fail('Chưa cấu hình máy chủ Supabase.',503);return createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})}
export async function authorize(request,admin=true,db=service()){
 const token=request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];if(!token)throw fail('Cần đăng nhập.',401);
 const {data,error}=await db.auth.getUser(token);if(error||!data.user)throw fail('Phiên đăng nhập không hợp lệ.',401);
 const profile=checked(await db.from('profiles').select('*').eq('id',data.user.id).single());
 if(!profile.active||(admin&&profile.role!=='admin'))throw fail('Không có quyền truy cập.',403);
 return {db,user:data.user,profile};
}
export async function body(request){if(request.method!=='POST')throw fail('Chỉ hỗ trợ POST.',405);const raw=await request.text();if(raw.length>250000)throw fail('Nội dung quá lớn.',413);try{return JSON.parse(raw)}catch{throw fail('JSON không hợp lệ.')}}
export const response=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
export const errorResponse=e=>response({error:e.status?e.message:'Máy chủ gặp lỗi. Vui lòng thử lại.'},e.status||500);
