-- updated_at maintenance
create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger set_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();

create trigger set_updated_at before update on public.video_projects
  for each row execute function public.set_updated_at();

create trigger set_updated_at before update on public.video_templates
  for each row execute function public.set_updated_at();

create trigger set_updated_at before update on public.video_render_jobs
  for each row execute function public.set_updated_at();

-- Auto-add the workspace creator as its owner member. SECURITY DEFINER so it
-- can insert into workspace_members even though the creator has no
-- membership row yet at the moment the workspace itself is inserted (the
-- workspace_members INSERT policy requires is_workspace_admin, which would
-- otherwise be false for a workspace that doesn't have any member yet).
create or replace function public.handle_new_workspace()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.workspace_members (workspace_id, user_id, role)
  values (new.id, new.owner_id, 'owner');
  return new;
end;
$$;

create trigger on_workspace_created
  after insert on public.workspaces
  for each row execute function public.handle_new_workspace();

-- Provision a profile row (and a default personal workspace, so the
-- dashboard has somewhere to land immediately after signup — see
-- docs/architecture.md) whenever a new Supabase Auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_slug_base text;
  v_workspace_id uuid;
begin
  v_full_name := coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1));

  insert into public.profiles (id, full_name)
  values (new.id, v_full_name);

  v_slug_base := regexp_replace(lower(v_full_name), '[^a-z0-9]+', '-', 'g');
  v_slug_base := trim(both '-' from v_slug_base);
  if v_slug_base = '' then
    v_slug_base := 'workspace';
  end if;

  insert into public.workspaces (name, slug, owner_id)
  values (
    v_full_name || ' — Meu espaço',
    left(v_slug_base, 40) || '-' || left(new.id::text, 8),
    new.id
  )
  returning id into v_workspace_id;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
