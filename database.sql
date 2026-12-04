-- =========================================================
-- Vistula Task Manager Extended - database schema
-- Student: Ozan Zaloglu (79789)
-- Run this in Supabase: SQL Editor -> New query -> Run
-- =========================================================

-- 1) Table: categories (the "one" side of the relationship)
create table if not exists public.categories (
  id   bigint generated always as identity primary key,
  name text not null check (length(trim(name)) > 0)
);

-- 2) Table: tasks (the "many" side of the relationship)
--    category_id is a FOREIGN KEY that points to categories.id
create table if not exists public.tasks (
  id          bigint generated always as identity primary key,
  title       text not null check (length(trim(title)) > 0),
  description text,
  completed   boolean not null default false,
  category_id bigint references public.categories (id) on delete set null
);

-- Index to make filtering by category faster
create index if not exists tasks_category_id_idx on public.tasks (category_id);

-- 3) Table privileges for the public API role "anon" (used by the web page)
grant usage on schema public to anon;
grant select, insert on public.categories to anon;
grant select, insert, update, delete on public.tasks to anon;

-- 4) Row Level Security (RLS)
--    RLS is enabled, and policies allow the public "anon" role used by the
--    web page to read and change data in these DEMONSTRATION tables only.
alter table public.categories enable row level security;
alter table public.tasks      enable row level security;

create policy "Public can read categories"   on public.categories for select to anon using (true);
create policy "Public can create categories" on public.categories for insert to anon with check (true);

create policy "Public can read tasks"   on public.tasks for select to anon using (true);
create policy "Public can create tasks" on public.tasks for insert to anon with check (true);
create policy "Public can update tasks" on public.tasks for update to anon using (true) with check (true);
create policy "Public can delete tasks" on public.tasks for delete to anon using (true);

-- 5) Sample data
insert into public.categories (name) values ('University'), ('Work'), ('Personal');

insert into public.tasks (title, description, completed, category_id) values
  ('Finish REST API assignment', 'Team Project - IT', true,  1),
  ('Prepare for oral assessment', 'Explain primary and foreign keys', false, 1),
  ('Write thesis outline', null, false, 1),
  ('Send weekly report', 'Every Friday', false, 2),
  ('Buy groceries', 'Milk, bread, eggs', true, 3),
  ('Call family', null, false, 3);
