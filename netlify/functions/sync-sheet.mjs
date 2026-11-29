import {authorize,body,checked,fail,response,errorResponse} from './lib/auth.mjs';
import {parseRows} from '../../shared/sheets.mjs';
export default async request=>{try{
 const {db,user}=await authorize(request);await body(request);
 const {GOOGLE_SHEETS_API_KEY:key,GOOGLE_SHEET_ID:id,SHEET_TABS_JSON:config}=process.env;if(!key||!id||!config)throw fail('Chưa cấu hình Google Sheets. Chưa có dữ liệu nào được nhập.',503);
 const tabs=JSON.parse(config);if(!Array.isArray(tabs)||!tabs.length)throw fail('Cần khai báo tab Sheet.');
 const url=new URL(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}`);url.searchParams.set('key',key);url.searchParams.set('includeGridData','true');for(const t of tabs)url.searchParams.append('ranges',`'${t.title.replaceAll("'","''")}'!A1:S2001`);
 const res=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!res.ok)throw fail(`Không đọc được Google Sheet (${res.status}). Kiểm tra quyền xem và API key.`,502);
 const sheet=await res.json();let items=[];
 for(const t of tabs){const s=sheet.sheets?.find(x=>x.properties.title===t.title);if(!s)throw fail(`Không tìm thấy tab ${t.title}`);const rows=s.data?.[0]?.rowData||[];if(rows.length>=2001)throw fail('Tab vượt giới hạn MVP 1999 buổi. Chưa nhập dữ liệu.');items.push(...parseRows(rows,t.course,t.title));}
 if(!items.length)throw fail('Không có dòng hợp lệ. Dữ liệu hiện tại được giữ nguyên.');
 const count=checked(await db.rpc('import_lessons',{items,actor_id:user.id}));return response({count,message:`Đã đồng bộ ${count} buổi. Các bản ghi đè được giữ nguyên.`});
}catch(e){return errorResponse(e)}};
