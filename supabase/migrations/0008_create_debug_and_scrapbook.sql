-- Debug Center and Scrapbook support.

create type public.debug_issue_priority as enum (
  'low',
  'mid',
  'high'
);

create type public.debug_issue_status as enum (
  'backlog',
  'investigating',
  'fixed'
);

create table public.debug_issues (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  specification_id uuid references public.specifications(id) on delete cascade,
  title text not null,
  description text not null default '',
  priority public.debug_issue_priority not null default 'mid',
  status public.debug_issue_status not null default 'backlog',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint debug_issues_title_not_blank check (char_length(trim(title)) > 0)
);

create table public.scrapbook_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  promoted_specification_id uuid references public.specifications(id) on delete set null,
  content text not null,
  status text not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint scrapbook_notes_content_not_blank check (char_length(trim(content)) > 0),
  constraint scrapbook_notes_status_check check (status in ('draft', 'promoted'))
);

create index debug_issues_project_id_idx on public.debug_issues(project_id);
create index debug_issues_specification_id_idx on public.debug_issues(specification_id);
create index debug_issues_priority_idx on public.debug_issues(priority);
create index debug_issues_status_idx on public.debug_issues(status);

create index scrapbook_notes_project_id_idx on public.scrapbook_notes(project_id);
create index scrapbook_notes_promoted_specification_id_idx on public.scrapbook_notes(promoted_specification_id);
create index scrapbook_notes_status_idx on public.scrapbook_notes(status);

create or replace function public.ensure_debug_issue_specification_belongs_to_project()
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
    raise exception 'Debug issue specification must belong to the same project.';
  end if;

  return new;
end;
$$;

create or replace function public.ensure_scrapbook_promoted_specification_belongs_to_project()
returns trigger
language plpgsql
as $$
begin
  if new.promoted_specification_id is null then
    return new;
  end if;

  if not exists (
    select 1
    from public.specifications
    where specifications.id = new.promoted_specification_id
      and specifications.project_id = new.project_id
  ) then
    raise exception 'Promoted specification must belong to the same project.';
  end if;

  return new;
end;
$$;

create trigger set_debug_issues_updated_at
before update on public.debug_issues
for each row
execute function public.set_updated_at();

create trigger set_scrapbook_notes_updated_at
before update on public.scrapbook_notes
for each row
execute function public.set_updated_at();

create trigger ensure_debug_issues_specification_project_match
before insert or update of project_id, specification_id on public.debug_issues
for each row
execute function public.ensure_debug_issue_specification_belongs_to_project();

create trigger ensure_scrapbook_promoted_specification_project_match
before insert or update of project_id, promoted_specification_id on public.scrapbook_notes
for each row
execute function public.ensure_scrapbook_promoted_specification_belongs_to_project();

alter table public.debug_issues enable row level security;
alter table public.scrapbook_notes enable row level security;

create policy "Users can view debug issues in their projects"
on public.debug_issues
for select
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = debug_issues.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can create debug issues in their projects"
on public.debug_issues
for insert
to authenticated
with check (
  exists (
    select 1
    from public.projects
    where projects.id = debug_issues.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can update debug issues in their projects"
on public.debug_issues
for update
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = debug_issues.project_id
      and projects.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.projects
    where projects.id = debug_issues.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can delete debug issues in their projects"
on public.debug_issues
for delete
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = debug_issues.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can view scrapbook notes in their projects"
on public.scrapbook_notes
for select
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = scrapbook_notes.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can create scrapbook notes in their projects"
on public.scrapbook_notes
for insert
to authenticated
with check (
  exists (
    select 1
    from public.projects
    where projects.id = scrapbook_notes.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can update scrapbook notes in their projects"
on public.scrapbook_notes
for update
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = scrapbook_notes.project_id
      and projects.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.projects
    where projects.id = scrapbook_notes.project_id
      and projects.owner_id = auth.uid()
  )
);

create policy "Users can delete scrapbook notes in their projects"
on public.scrapbook_notes
for delete
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = scrapbook_notes.project_id
      and projects.owner_id = auth.uid()
  )
);
