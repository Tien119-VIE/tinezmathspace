export const defaultSiteUrl='https://musical-truffle-395188.netlify.app/';
export const socialImage={file:'tinezmathspace-social-v1.png',width:1731,height:909};
export const socialTitle='TinezMathSpace · Hiểu sâu. Vững bước. Tiến xa.';
export const socialDescription='Học cùng Tinez: Toán 10–12, Vật lý 12, Tổng ôn – Luyện đề – Thực chiến THPTQG và V-ACT ĐGNL ĐHQG TP.HCM.';
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function normalizeSiteUrl(value=defaultSiteUrl){const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('SITE_URL phải là URL HTTPS gốc, không chứa mật khẩu, đường dẫn, query hoặc hash.');return u.origin+'/'}
export function socialTags(value=defaultSiteUrl){const site=normalizeSiteUrl(value),image=site+socialImage.file;
 const tags=[['property','og:type','website'],['property','og:site_name','TinezMathSpace'],['property','og:locale','vi_VN'],['property','og:title',socialTitle],['property','og:description',socialDescription],['property','og:url',site],['property','og:image',image],['property','og:image:secure_url',image],['property','og:image:type','image/png'],['property','og:image:width',String(socialImage.width)],['property','og:image:height',String(socialImage.height)],['property','og:image:alt','TinezMathSpace — Học cùng Tinez: Toán 10–12, Vật lý 12 và V-ACT ĐGNL. Khối lập phương kính xanh và hình học không gian.'],['name','twitter:card','summary_large_image'],['name','twitter:title',socialTitle],['name','twitter:description',socialDescription],['name','twitter:image',image],['name','twitter:image:alt','TinezMathSpace · Hiểu sâu. Vững bước. Tiến xa.']];
 return `<link rel="canonical" href="${escape(site)}"/>\n`+tags.map(([attr,key,content])=>`<meta ${attr}="${key}" content="${escape(content)}"/>`).join('\n');
}
