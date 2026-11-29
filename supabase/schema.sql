-- Run once in a fresh Supabase project's SQL editor.
begin;
create table public.profiles(id uuid primary key references auth.users on delete cascade, display_name text not null default '', role text not null default 'student' check(role in ('student','admin')), active boolean not null default true);
create table public.courses(id text primary key, title text not null, category text not null check(category in ('10','11','12','V-ACT','TONG-ON','LUYEN-DE','THUC-CHIEN','LY-12')), description text not null default '');
create table public.enrollments(user_id uuid references public.profiles on delete cascade, course_id text references public.courses on delete cascade, primary key(user_id,course_id));
create table public.lessons(id uuid primary key default gen_random_uuid(),course_id text not null references public.courses on delete cascade,source text not null default 'manual' check(source in ('manual','sheet')),source_key text,position integer not null default 0,content jsonb not null,override jsonb,updated_at timestamptz not null default now(),unique(course_id,source_key));
create table public.progress(user_id uuid references public.profiles on delete cascade,lesson_id uuid references public.lessons on delete cascade,completed boolean not null default false,note text not null default '',primary key(user_id,lesson_id));
create table public.audit_log(id bigint generated always as identity primary key,actor uuid,action text not null,target text,created_at timestamptz not null default now());
create function public.new_profile() returns trigger language plpgsql security definer set search_path='' as $$begin insert into public.profiles(id,display_name) values(new.id,coalesce(new.raw_user_meta_data->>'display_name',''));return new;end$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.new_profile();
create function public.is_active() returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.profiles where id=auth.uid() and active)$$;
create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and active)$$;
create function public.has_course(cid text) returns boolean language sql stable security definer set search_path='' as $$select public.is_active() and exists(select 1 from public.enrollments where user_id=auth.uid() and course_id=cid)$$;
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.lessons enable row level security;
alter table public.progress enable row level security;
alter table public.audit_log enable row level security;
create policy profiles_read on public.profiles for select to authenticated using(id=auth.uid() or public.is_admin());
create policy courses_read on public.courses for select to authenticated using(public.is_admin() or public.has_course(id));
create policy enrollments_read on public.enrollments for select to authenticated using(public.is_admin() or (user_id=auth.uid() and public.is_active()));
create policy lessons_read on public.lessons for select to authenticated using(public.is_admin() or (public.has_course(course_id) and coalesce((coalesce(override,content)->>'published')::boolean,false)));
create policy progress_read on public.progress for select to authenticated using(user_id=auth.uid() and public.is_active());
create policy progress_insert on public.progress for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.lessons where id=lesson_id));
create policy progress_update on public.progress for update to authenticated using(user_id=auth.uid() and public.is_active()) with check(user_id=auth.uid() and exists(select 1 from public.lessons where id=lesson_id));
create policy audit_read on public.audit_log for select to authenticated using(public.is_admin());
-- No browser write privileges for roles, accounts, memberships or content.
revoke all on public.profiles,public.courses,public.enrollments,public.lessons,public.progress,public.audit_log from anon,authenticated;
grant select on public.profiles,public.courses,public.enrollments,public.lessons,public.progress,public.audit_log to authenticated;
grant insert,update on public.progress to authenticated;
grant all on public.profiles,public.courses,public.enrollments,public.lessons,public.progress,public.audit_log to service_role;
grant usage,select on sequence public.audit_log_id_seq to service_role;
-- Atomic, serialized import. Does not modify overrides or remove missing rows.
create function public.import_lessons(items jsonb, actor_id uuid) returns integer language plpgsql security definer set search_path='' as $$
declare item jsonb; n integer:=0;
begin
 perform pg_advisory_xact_lock(97315001);
 for item in select value from jsonb_array_elements(items) loop
  insert into public.lessons(course_id,source,source_key,position,content) values(item->>'course_id','sheet',item->>'source_key',(item->>'position')::integer,item->'content')
  on conflict(course_id,source_key) do update set content=excluded.content,position=excluded.position,updated_at=now();
  n:=n+1;
 end loop;
 insert into public.audit_log(actor,action,target) values(actor_id,'sheet_sync',n::text);
 return n;
end$$;
create function public.set_enrollments(uid uuid, course_ids text[]) returns void language plpgsql security definer set search_path='' as $$begin
 delete from public.enrollments where user_id=uid;
 insert into public.enrollments(user_id,course_id) select uid,unnest(course_ids);
end$$;
revoke execute on function public.import_lessons(jsonb,uuid),public.set_enrollments(uuid,text[]) from public,anon,authenticated;
grant execute on function public.import_lessons(jsonb,uuid),public.set_enrollments(uuid,text[]) to service_role;
insert into public.courses(id,title,category,description) values
('toan-11','Toán 11 · Hiểu sâu, nhớ lâu','11','Vững lượng giác, dãy số và hình học không gian. Hiểu bản chất, tự tin giải bài.'),
('toan-12','Toán 12 · Vững bước về đích','12','Nắm chắc kiến thức lớp 12, kết nối các chuyên đề và phát triển tư duy giải toán.'),
('toan-10','Toán 10 · Nền tảng vững vàng','10','Xây nền kiến thức THPT qua từng bài học, từng phương pháp và từng lần luyện tập.'),
('v-act','V-ACT · ĐGNL ĐHQG TP.HCM','V-ACT','Toán học, tư duy logic, suy luận khoa học, phân tích số liệu, Tiếng Anh và Tiếng Việt.'),
('tong-on-thptqg','Tổng ôn THPTQG · Hệ thống trọng tâm','TONG-ON','Kết nối kiến thức Toán, củng cố các dạng bài và lấp khoảng trống trước kỳ thi.'),
('luyen-de-thptqg','Luyện đề THPTQG · Rèn kỹ năng','LUYEN-DE','Luyện các bộ đề Toán, đối chiếu lời giải và cải thiện cách xử lý từng dạng câu hỏi.'),
('thuc-chien-thptqg','Thực chiến THPTQG · Sẵn sàng về đích','THUC-CHIEN','Thực hành đề tổng hợp môn Toán, rèn chiến thuật và phân bổ thời gian làm bài.'),
('ly-12','Vật lý 12 · Hiểu hiện tượng, vững bài tập','LY-12','Từ hiện tượng đến mô hình: vật lý nhiệt, khí lí tưởng, từ trường và vật lý hạt nhân.');
commit;
