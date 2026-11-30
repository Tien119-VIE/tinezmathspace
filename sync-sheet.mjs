import handle from '../netlify/functions/sync-sheet.mjs';

export default {
  fetch(request) {
    if (request.method !== 'POST') {
      return Response.json({error:'Chỉ hỗ trợ POST.'}, {
        status:405,
        headers:{Allow:'POST','Cache-Control':'no-store'},
      });
    }
    return handle(request);
  },
};
