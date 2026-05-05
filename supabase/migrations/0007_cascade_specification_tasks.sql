-- Keep database-level behavior aligned with the app-level delete flow.
-- Deleting a specification should remove its linked tasks, not detach them.

alter table public.tasks
drop constraint if exists tasks_specification_id_fkey;

alter table public.tasks
add constraint tasks_specification_id_fkey
foreign key (specification_id)
references public.specifications(id)
on delete cascade;
