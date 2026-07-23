-- Row Level Security — every table below has RLS enabled with explicit
-- select/insert/update/delete policies (master doc, seção 8: "RLS
-- obrigatória... Criar políticas explícitas de select, insert, update e
-- delete"). Where a table has no policy for an operation, that operation is
-- denied for the `authenticated`/`anon` roles by default — those are the
-- operations only the service-role worker/backend may perform.

-- ============================================================================
-- profiles
-- ============================================================================
alter table public.profiles enable row level security;

create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.shares_workspace_with(id));

create policy profiles_update on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- No insert/delete policy: rows are created by the handle_new_user trigger
-- (SECURITY DEFINER) and removed via the auth.users cascade.

-- ============================================================================
-- workspaces
-- ============================================================================
alter table public.workspaces enable row level security;

create policy workspaces_select on public.workspaces
  for select to authenticated
  using (public.is_workspace_member(id));

create policy workspaces_insert on public.workspaces
  for insert to authenticated
  with check (owner_id = auth.uid());

create policy workspaces_update on public.workspaces
  for update to authenticated
  using (public.is_workspace_admin(id))
  with check (public.is_workspace_admin(id));

create policy workspaces_delete on public.workspaces
  for delete to authenticated
  using (owner_id = auth.uid());

-- ============================================================================
-- workspace_members
-- ============================================================================
alter table public.workspace_members enable row level security;

create policy workspace_members_select on public.workspace_members
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy workspace_members_insert on public.workspace_members
  for insert to authenticated
  with check (public.is_workspace_admin(workspace_id));

create policy workspace_members_update on public.workspace_members
  for update to authenticated
  using (public.is_workspace_admin(workspace_id))
  with check (public.is_workspace_admin(workspace_id));

create policy workspace_members_delete on public.workspace_members
  for delete to authenticated
  using (public.is_workspace_admin(workspace_id) or user_id = auth.uid());

-- ============================================================================
-- video_projects
-- ============================================================================
alter table public.video_projects enable row level security;

create policy video_projects_select on public.video_projects
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy video_projects_insert on public.video_projects
  for insert to authenticated
  with check (public.can_edit_workspace(workspace_id) and created_by = auth.uid());

create policy video_projects_update on public.video_projects
  for update to authenticated
  using (public.can_edit_workspace(workspace_id))
  with check (public.can_edit_workspace(workspace_id));

create policy video_projects_delete on public.video_projects
  for delete to authenticated
  using (public.can_edit_workspace(workspace_id));

-- ============================================================================
-- video_assets
-- ============================================================================
alter table public.video_assets enable row level security;

create policy video_assets_select on public.video_assets
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy video_assets_insert on public.video_assets
  for insert to authenticated
  with check (public.can_edit_workspace(workspace_id) and uploaded_by = auth.uid());

create policy video_assets_update on public.video_assets
  for update to authenticated
  using (public.can_edit_workspace(workspace_id))
  with check (public.can_edit_workspace(workspace_id));

create policy video_assets_delete on public.video_assets
  for delete to authenticated
  using (public.can_edit_workspace(workspace_id));

-- ============================================================================
-- video_timelines — append-only: select + insert only, never update/delete.
-- ============================================================================
alter table public.video_timelines enable row level security;

create policy video_timelines_select on public.video_timelines
  for select to authenticated
  using (
    exists (
      select 1 from public.video_projects p
      where p.id = video_timelines.project_id
        and public.is_workspace_member(p.workspace_id)
    )
  );

create policy video_timelines_insert on public.video_timelines
  for insert to authenticated
  with check (
    exists (
      select 1 from public.video_projects p
      where p.id = video_timelines.project_id
        and public.can_edit_workspace(p.workspace_id)
    )
  );

-- ============================================================================
-- video_render_jobs
-- ============================================================================
alter table public.video_render_jobs enable row level security;

create policy video_render_jobs_select on public.video_render_jobs
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy video_render_jobs_insert on public.video_render_jobs
  for insert to authenticated
  with check (public.can_edit_workspace(workspace_id));

-- Regular users may only touch cancel_requested_at in practice (enforced by
-- the API route, not by a column-level grant); status/progress/output are
-- written by the worker through the service-role client, which bypasses RLS.
create policy video_render_jobs_update on public.video_render_jobs
  for update to authenticated
  using (public.can_edit_workspace(workspace_id))
  with check (public.can_edit_workspace(workspace_id));

-- ============================================================================
-- video_render_logs — written only by the worker (service role); users can
-- read them for their own workspace's jobs.
-- ============================================================================
alter table public.video_render_logs enable row level security;

create policy video_render_logs_select on public.video_render_logs
  for select to authenticated
  using (
    exists (
      select 1 from public.video_render_jobs j
      where j.id = video_render_logs.render_job_id
        and public.is_workspace_member(j.workspace_id)
    )
  );

-- ============================================================================
-- video_templates — read-only reference catalog for any signed-in user.
-- ============================================================================
alter table public.video_templates enable row level security;

create policy video_templates_select on public.video_templates
  for select to authenticated
  using (is_active);

-- ============================================================================
-- ai_generations
-- ============================================================================
alter table public.ai_generations enable row level security;

create policy ai_generations_select on public.ai_generations
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy ai_generations_insert on public.ai_generations
  for insert to authenticated
  with check (public.can_edit_workspace(workspace_id));
