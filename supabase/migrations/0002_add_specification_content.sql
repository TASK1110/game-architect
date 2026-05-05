alter table public.specifications
add column if not exists content text not null default '';
