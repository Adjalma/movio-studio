-- RLS policies only govern *row* visibility; the Data API role still needs
-- the underlying SQL privilege to attempt the operation at all. Recent
-- Supabase projects (local CLI and new cloud projects) no longer
-- auto-expose tables created in `public` to `anon`/`authenticated` — that
-- has to be granted explicitly, which is what this migration does.
--
-- Only `authenticated` gets access; `anon` is intentionally left out since
-- every table here requires a signed-in, workspace-scoped user (see
-- docs/security.md). Table-level grants are a coarse "can attempt at all"
-- gate — the actual per-row authorization still comes entirely from the
-- RLS policies in 20260720000003_rls_policies.sql.

grant usage on schema public to authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.workspaces,
  public.workspace_members,
  public.video_projects,
  public.video_assets,
  public.video_timelines,
  public.video_render_jobs,
  public.video_render_logs,
  public.video_templates,
  public.ai_generations
to authenticated;

grant usage, select on all sequences in schema public to authenticated;

-- Keep future migrations from silently losing this: any new table/sequence
-- created by the migration role in `public` is auto-granted the same way.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
