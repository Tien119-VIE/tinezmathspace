export default function syncSheet() {
  return Response.json(
    {error:'Đồng bộ Google Sheet đã dừng. Hãy quản lý buổi học trực tiếp trong Quản trị.'},
    {status:410, headers:{'Cache-Control':'no-store'}},
  );
}
