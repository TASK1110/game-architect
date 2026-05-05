# GameArchitect

GameArchitect is a production-planning workspace for solo game developers. It keeps concept notes, design specifications, milestones, and tasks in one focused dashboard.

## Folder Structure

```txt
src/
  app/
    layout.tsx
    page.tsx
    globals.css
    concepts/
    specs/
    calendar-tasks/
  components/
    providers/
      app-providers.tsx
    shell/
      sidebar.tsx
  hooks/
    use-projects.tsx
    use-specifications.ts
    use-tasks.ts
    use-toast.tsx
  lib/
    supabase/
      client.ts
      types.ts
  types/
supabase/
  migrations/
    0001_create_gamearchitect_schema.sql
    0002_add_specification_content.sql
    0003_add_account_delete_rpc.sql
    0004_create_profiles.sql
    0005_add_specification_dimensions.sql
    0006_add_project_concept_fields.sql
    0007_cascade_specification_tasks.sql
    0008_create_debug_and_scrapbook.sql
```

## Getting Started

```bash
npm install
npm run dev
```

Supabase connection values should be placed in `.env.local`.

## Deployment

For Vercel, set these environment variables in Project Settings:

```txt
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL
```

Use the production origin for `NEXT_PUBLIC_SITE_URL`, for example:

```txt
https://your-app-name.vercel.app
```

In Supabase Auth settings, add callback URLs for both local development and
production:

```txt
http://localhost:3000/auth/callback
https://your-app-name.vercel.app/auth/callback
```

## Database

The initial Supabase schema is defined in:

```txt
supabase/migrations/0001_create_gamearchitect_schema.sql
```

It creates `projects`, `specifications`, and `tasks`, including Auth-aware row level security policies.

`supabase/migrations/0004_create_profiles.sql` adds the `profiles` table used to
persist the signed-in user's language preference across sessions.

`supabase/migrations/0005_add_specification_dimensions.sql` adds a flexible
`specifications.dimensions` JSONB column for visual and multidimensional screen
design data.

`supabase/migrations/0006_add_project_concept_fields.sql` adds lightweight
concept fields for target audience and world/story notes.

`supabase/migrations/0007_cascade_specification_tasks.sql` changes linked tasks
to be deleted when their parent specification is deleted.

`supabase/migrations/0008_create_debug_and_scrapbook.sql` adds the Debug Center
issue table and Scrapbook note table, including RLS policies and specification
links.

`AppProviders` wires project selection and toast feedback across all screens. The data hooks in `src/hooks/` are the client-side boundary for Supabase reads and writes.
