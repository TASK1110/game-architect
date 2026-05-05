-- GameArchitect initial schema for Supabase.
-- Projects are owned by auth.users. Specifications and tasks inherit access
-- through their parent project.

create extension if not exists "pgcrypto";

create type public.project_status as enum (
  'concept',
  'prototype',
  'production',
  'released',
  'archived'
);

create type public.specification_status as enum (
  'draft',
  'review',
  'approved',
  'deprecated'
);

create type public.task_status as enum (
  'backlog',
  'todo',
  'in_progress',
  'blocked',
  'done',
  'cancelled'
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  genre text not null default '',
  core_experience text not null default '',
  codename text,
  pitch text,
  target_platforms text[] not null default '{}',
  status public.project_status not null default 'concept',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_title_not_blank check (char_length(trim(title)) > 0)
);

create table public.specifications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  category text not null default 'general',
  description text,
  content text not null default '',
  logic_breakdown jsonb not null default '[]'::jsonb,
  parameters jsonb not null default '{}'::jsonb,
  rules jsonb not null default '[]'::jsonb,
  status public.specification_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint specifications_title_not_blank check (char_length(trim(title)) > 0)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  specification_id uuid references public.specifications(id) on delete set null,
  title text not null,
  description text,
  due_date date,
  priority smallint not null default 3,
  status public.task_status not null default 'todo',
  labels text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_title_not_blank check (char_length(trim(title)) > 0),
  constraint tasks_priority_range check (priority between 1 and 5)
);

create index projects_owner_id_idx on public.projects(owner_id);
create index projects_status_idx on public.projects(status);

create index specifications_project_id_idx on public.specifications(project_id);
create index specifications_status_idx on public.specifications(status);
create index specifications_category_idx on public.specifications(category);

create index tasks_project_id_idx on public.tasks(project_id);
create index tasks_specification_id_idx on public.tasks(specification_id);
create index tasks_status_idx on public.tasks(status);
create index tasks_due_date_idx on public.tasks(due_date);
create index tasks_priority_idx on public.tasks(priority);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.ensure_task_specification_belongs_to_project()
returns trigger
language plpgsql
as $$
begin
  if new.specification_id is null then
    return new;
  end if;

  if not exists (
    select 1
    from public.specifications
    where specifications.id = new.specification_id
      and specifications.project_id = new.project_id
  ) then
    raise exception 'Task specification must belong to the same project.';
  end if;

  return new;
end;
$$;

create trigger set_projects_updated_at
before update on public.projects
for each row
execute function public.set_updated_at();

create trigger set_specifications_updated_at
before update on public.specifications
for each row
execute function public.set_updated_at();

create trigger set_tasks_updated_at
before update on public.tasks
for each row
execute function public.set_updated_at();

create trigger ensure_tasks_specification_project_match
before insert or update of project_id, specification_id on public.tasks
for each row
execute function public.ensure_task_specification_belongs_to_project();

alter table public.projects enable row level security;
alter table public.specifications enable row level security;
alter table public.tasks enable row level security;

create policy "Users can view their own projects"
on public.projects
for select
to authenticated
using (owner_id = auth.uid());

create policy "Users can create their own projects"
on public.projects
for insert
to authenticated
with check (owner_id = auth.uid());

create policy "Users can update their own projects"
on public.projects
for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

create policy "Users can delete their own projects"
on public.projects
for delete
to authenticated
using (owner_id = auth.uid());

create policy "Users can view specifications in their projects"
on public.specifications
for select
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = specifications.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can create specifications in their projects"
on public.specifications
for insert
to authenticated
with check (
  exists (
    select 1
    from public.projects
    where projects.id = specifications.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can update specifications in their projects"
on public.specifications
for update
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = specifications.project_id
      and projects.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.projects
    where projects.id = specifications.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can delete specifications in their projects"
on public.specifications
for delete
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = specifications.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can view tasks in their projects"
on public.tasks
for select
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = tasks.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can create tasks in their projects"
on public.tasks
for insert
to authenticated
with check (
  exists (
    select 1
    from public.projects
    where projects.id = tasks.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can update tasks in their projects"
on public.tasks
for update
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = tasks.project_id
      and projects.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.projects
    where projects.id = tasks.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can delete tasks in their projects"
on public.tasks
for delete
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = tasks.project_id
      and projects.owner_id = auth.uid()
  )
);
