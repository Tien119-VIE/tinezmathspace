-- Run AFTER schema.sql in a disposable test project. All fixtures roll back.
begin;
insert into auth.users(id,email) values('00000000-0000-0000-0000-000000000011','rls-a@example.test'),('00000000-0000-0000-0000-000000000012','rls-b@example.test');
insert into public.enrollments values('00000000-0000-0000-0000-000000000011','toan-11'),('00000000-0000-0000-0000-000000000011','toan-12'),('00000000-0000-0000-0000-000000000012','toan-10');
insert into public.lessons(id,course_id,content) values
('00000000-0000-0000-0000-000000000101','toan-11','{"published":true}'),
('00000000-0000-0000-0000-000000000102','toan-12','{"published":true}'),
('00000000-0000-0000-0000-000000000103','toan-10','{"published":true}'),
('00000000-0000-0000-0000-000000000104','toan-11','{"published":false}');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',true);
do $$begin
 if (select count(*) from public.lessons where id::text like '00000000-0000-0000-0000-00000000010%')<>2 then raise exception 'FAIL: course isolation / draft visibility';end if;
 begin update public.profiles set role='admin' where id=auth.uid();raise exception 'FAIL: self promotion';exception when insufficient_privilege then null;end;
 begin insert into public.progress(user_id,lesson_id) values('00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000101');raise exception 'FAIL: cross-user progress';exception when insufficient_privilege then null;end;
 insert into public.progress(user_id,lesson_id,completed) values(auth.uid(),'00000000-0000-0000-0000-000000000101',true);
end$$;
reset role;
update public.profiles set active=false where id='00000000-0000-0000-0000-000000000011';
set local role authenticated;
do $$begin if exists(select 1 from public.lessons) then raise exception 'FAIL: locked user retains access';end if;end$$;
reset role;
rollback;
