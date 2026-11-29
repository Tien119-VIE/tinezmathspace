import {validateContent,safeUrl} from './content.mjs';
// Zero-based columns from the supplied screenshot; trailing columns are extensions.
export const columns={title:0,status:1,record:2,handout:3,exercise:4,notes:5,homework:6,answer:7,notes2:8,id:9,course:10,record2:11,record3:12,handwritten:13,azota:14,meet:15,scheduled:16,due:17,published:18};
const text=c=>String(c?.formattedValue??c?.effectiveValue?.stringValue??'').trim();
export function links(c){
 const found=[c?.hyperlink,...(c?.textFormatRuns||[]).map(r=>r.format?.link?.uri),c?.userEnteredFormat?.textFormat?.link?.uri];
 const formula=c?.userEnteredValue?.formulaValue||'';const m=formula.match(/^=HYPERLINK\(\s*"([^"]+)"/i);if(m)found.push(m[1]);
 found.push(...text(c).split(/[\n\s]+/));return [...new Set(found.map(safeUrl).filter(Boolean))];
}
export function parseRows(rows,course,tab){
 const result=[],seen=new Set();
 for(let i=1;i<rows.length;i++){
  const cells=rows[i].values||[],at=k=>cells[columns[k]],t=k=>text(at(k));if(!t('title'))continue;
  const id=t('id');if(!/^[A-Za-z0-9_-]{1,100}$/.test(id))throw Error(`${tab} dòng ${i+1}: thêm ID ổn định ở cột J.`);
  const key=`${tab}:${id}`;if(seen.has(key))throw Error(`ID trùng: ${key}`);seen.add(key);
  if(t('course')&&t('course')!==course)throw Error(`${key}: cột K khác khóa được ánh xạ.`);
  const resources=[];for(const [col,kind] of Object.entries({record:'record',record2:'record',record3:'record',handout:'handout',exercise:'exercise',homework:'homework',answer:'answer',handwritten:'handwritten',azota:'azota',meet:'meet'}))links(at(col)).forEach((url,n)=>resources.push({kind,url,label:`${col}${n?' '+(n+1):''}`}));
  const published=t('published').toLowerCase();if(!['','true','false','1','0','có','không'].includes(published))throw Error(`${key}: cột S dùng TRUE/FALSE.`);
  const notes=[t('notes'),t('notes2'),...['record','handout','exercise','homework','answer','handwritten'].filter(k=>t(k)&&!links(at(k)).length).map(k=>`${k}: ${t(k)}`)].filter(Boolean).join('\n');
  result.push({course_id:course,source_key:key,position:i,content:validateContent({title:t('title'),status:t('status')||'Chưa có bài',notes,resources,published:['true','1','có'].includes(published),scheduled_at:t('scheduled'),due_at:t('due')})});
 }return result;
}
