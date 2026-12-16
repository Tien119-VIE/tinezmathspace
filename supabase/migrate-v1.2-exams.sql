-- Migration v1.2: Persistent Exams & Exam Attempts for Teacher Exam Studio & Exam Mode
-- Safe to run on an existing TinezMathSpace Supabase database (does NOT reset existing tables).
begin;

create table if not exists public.exams (
  id text primary key,
  course_id text not null references public.courses(id) on delete cascade,
  title text not null,
  subtitle text not null default '',
  preset text not null check (preset in ('thptqg', 'vact')),
  duration_minutes integer not null default 90 check (duration_minutes >= 5),
  scoring jsonb not null default '{}'::jsonb,
  questions jsonb not null default '[]'::jsonb,
  pdf_pages jsonb not null default '[]'::jsonb,
  source_mode text not null default 'latex' check (source_mode in ('latex', 'pdf')),
  raw_latex text not null default '',
  published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_exams_course_updated
  on public.exams (course_id, updated_at desc);

create table if not exists public.exam_attempts (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  exam_id text not null references public.exams(id) on delete cascade,
  exam_title text not null,
  preset text not null check (preset in ('thptqg', 'vact')),
  answers jsonb not null default '{}'::jsonb,
  flagged_ids jsonb not null default '[]'::jsonb,
  elapsed_seconds integer not null default 0,
  grading jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now()
);

create index if not exists idx_exam_attempts_user
  on public.exam_attempts (user_id, submitted_at desc);

alter table public.exams enable row level security;
alter table public.exam_attempts enable row level security;

-- Drop existing policies before recreating for idempotent re-runs
drop policy if exists exams_read on public.exams;
drop policy if exists exam_attempts_read on public.exam_attempts;
drop policy if exists exam_attempts_insert on public.exam_attempts;

-- Admins can read all exams; active students can only read published exams of their enrolled courses.
create policy exams_read on public.exams
  for select to authenticated
  using (
    public.is_admin()
    or (published and public.has_course(course_id))
  );

-- Students can read and insert their own exam attempts for accessible exams; admins can read all.
create policy exam_attempts_read on public.exam_attempts
  for select to authenticated
  using (
    public.is_admin()
    or (user_id = auth.uid() and public.is_active())
  );

create policy exam_attempts_insert on public.exam_attempts
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_active()
    and exists (
      select 1 from public.exams e
      where e.id = exam_id
        and (public.is_admin() or (e.published and public.has_course(e.course_id)))
    )
  );

-- No browser write privileges on public.exams; admin create/edit/delete goes through server-side /api/admin.
revoke all on public.exams, public.exam_attempts from anon, authenticated;
grant select on public.exams to authenticated;
grant select, insert on public.exam_attempts to authenticated;
grant all on public.exams, public.exam_attempts to service_role;

commit;
