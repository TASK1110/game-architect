-- Flexible visual/multidimensional design payload for screen-level specs.
-- The app stores dynamic design dimensions here so future fields such as
-- sound, VFX, camera, animation, or accessibility can be added without schema churn.

alter table public.specifications
add column if not exists dimensions jsonb not null default '{}'::jsonb;
