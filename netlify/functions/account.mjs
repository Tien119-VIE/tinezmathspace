import {authorize,body,checked,fail,response,errorResponse,service} from './lib/auth.mjs';
export default async request=>{try{
 const {db,user}=await authorize(request,false),b=await body(request);
 if(b.action==='password'){
  if(typeof b.password!=='string'||b.password.length<12||!b.currentPassword)throw fail('Nhập mật khẩu hiện tại và mật khẩu mới ít nhất 12 ký tự.');
  // Reauthenticate without replacing the browser's current session.
  const reauth=service();const {error}=await reauth.auth.signInWithPassword({email:user.email,password:b.currentPassword});if(error)throw fail('Mật khẩu hiện tại không đúng.',403);
  await reauth.auth.signOut({scope:'local'});
  checked(await db.auth.admin.updateUserById(user.id,{password:b.password}));
 }else if(b.action!=='login')throw fail('Thao tác không hợp lệ.');
 checked(await db.from('audit_log').insert({actor:user.id,action:b.action==='login'?'app_login':'password_change',target:user.id}));return response({ok:true});
}catch(e){return errorResponse(e)}};
