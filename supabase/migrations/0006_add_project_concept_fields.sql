-- Lightweight concept fields. Detailed implementation stays in specifications.

alter table public.projects
add column if not exists target_audience text,
add column if not exists world_story text;
