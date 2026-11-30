import {createClient} from '@supabase/supabase-js';
export const configured=Boolean(import.meta.env.VITE_SUPABASE_URL&&import.meta.env.VITE_SUPABASE_ANON_KEY);
export const db=configured?createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY):null;
export async function api(endpoint, body) {
  const {data, error} = await db.auth.getSession();
  if (error) throw error;
  const token = data.session?.access_token;
  if (!token) throw Error('Bạn cần đăng nhập lại để tiếp tục.');

  const base = (import.meta.env.VITE_API_BASE || '/api').replace(/\/$/, '');
  const response = await fetch(`${base}/${endpoint}`, {
    method:'POST',
    headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`},
    body:JSON.stringify(body),
  });

  if (response.status === 404) {
    throw Error(`Không tìm thấy ${base}/${endpoint} (404). Kiểm tra bản triển khai và thư mục api.`);
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw Error(`API trả về nội dung không phải JSON (HTTP ${response.status}). Kiểm tra đường dẫn API và cấu hình triển khai.`);
  }
  const result = await response.json().catch(() => {
    throw Error(`API trả về JSON không hợp lệ (HTTP ${response.status}).`);
  });
  if (!response.ok) throw Error(result?.error || `Không thể thực hiện thao tác (HTTP ${response.status}).`);
  return result;
}
export function check(result){if(result.error)throw result.error;return result.data;}
