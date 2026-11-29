// Opt-in end-to-end RLS smoke check against a configured, seeded test project.
import test from 'node:test';import assert from 'node:assert/strict';import {createClient} from '@supabase/supabase-js';
const ready=['TEST_SUPABASE_URL','TEST_SUPABASE_ANON_KEY','TEST_STUDENT_EMAIL','TEST_STUDENT_PASSWORD','TEST_ALLOWED_LESSON','TEST_DENIED_LESSON'].every(k=>process.env[k]);
test('live RLS: anonymous denied; student sees enrolled published lesson only; cannot self-promote',{skip:!ready},async()=>{
 const db=createClient(process.env.TEST_SUPABASE_URL,process.env.TEST_SUPABASE_ANON_KEY);
 let result=await db.from('lessons').select('*');assert.ok(result.error||result.data.length===0);
 const auth=await db.auth.signInWithPassword({email:process.env.TEST_STUDENT_EMAIL,password:process.env.TEST_STUDENT_PASSWORD});assert.equal(auth.error,null);
 result=await db.from('lessons').select('id').eq('id',process.env.TEST_ALLOWED_LESSON);assert.equal(result.error,null);assert.equal(result.data.length,1);
 result=await db.from('lessons').select('id').eq('id',process.env.TEST_DENIED_LESSON);assert.equal(result.error,null);assert.equal(result.data.length,0);
 result=await db.from('profiles').update({role:'admin'}).eq('id',auth.data.user.id);assert.ok(result.error);
 result=await db.from('lessons').insert({course_id:'toan-11',content:{title:'unauthorized'}});assert.ok(result.error);
 await db.auth.signOut();
});
