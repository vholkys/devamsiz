-- Devamsız: Initial schema (local-first cloud backup & sync)
-- Tables: semesters, courses, absence_logs (append-only)
-- RLS enabled on all tables; NO SECURITY DEFINER functions in public schema.

create table if not exists public.semesters (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table if not exists public.courses (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  semester_id uuid not null references public.semesters(id) on delete cascade,
  name text not null,
  max_absences numeric(6,2) not null check (max_absences > 0),
  unit text not null default 'saat' check (unit in ('saat', 'ders')),
  step numeric(5,2) not null default 1 check (step > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.absence_logs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  delta numeric(6,2) not null,
  created_at timestamptz not null default now()
);

-- Indexes for common sync & query patterns
create index if not exists idx_semesters_user_active
  on public.semesters (user_id, is_active);

create index if not exists idx_courses_user_semester
  on public.courses (user_id, semester_id);

create index if not exists idx_courses_semester_id
  on public.courses (semester_id);

create index if not exists idx_absence_logs_course_created
  on public.absence_logs (course_id, created_at desc);

create index if not exists idx_absence_logs_user
  on public.absence_logs (user_id);

-- Explicit Data API grants (absence_logs is append-only)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.semesters, public.courses to authenticated;
grant select, insert on public.absence_logs to authenticated;

-- Enable Row Level Security
alter table public.semesters enable row level security;
alter table public.courses enable row level security;
alter table public.absence_logs enable row level security;

-- semesters policies
create policy "semesters_select_own"
  on public.semesters
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "semesters_insert_own"
  on public.semesters
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "semesters_update_own"
  on public.semesters
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "semesters_delete_own"
  on public.semesters
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- courses policies
create policy "courses_select_own"
  on public.courses
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "courses_insert_own"
  on public.courses
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "courses_update_own"
  on public.courses
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "courses_delete_own"
  on public.courses
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- absence_logs policies (append-only: select + insert)
create policy "absence_logs_select_own"
  on public.absence_logs
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "absence_logs_insert_own"
  on public.absence_logs
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
