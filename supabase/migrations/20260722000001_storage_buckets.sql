-- Private Storage buckets (master doc, seção 8). Path convention enforced by
-- application code, not by the database:
--   video-project-assets/{workspace_id}/{project_id}/{asset_id}/{filename}
--   video-renders/{workspace_id}/{project_id}/{render_job_id}/(video.mp4|thumbnail.jpg)
--   video-template-assets/{template_key}/{filename}
--
-- Bucket-level file_size_limit is a single flat ceiling per bucket (Storage
-- has no per-mime-type limit) — the finer per-kind caps from the master doc
-- (imagem 20MB, áudio 100MB, vídeo 500MB) are enforced in application code
-- before a signed upload URL is ever issued (see Fase 2 upload route).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'video-project-assets',
    'video-project-assets',
    false,
    524288000, -- 500MB ceiling (largest allowed kind: video)
    array[
      'video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v',
      'image/jpeg', 'image/png', 'image/webp',
      'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/x-m4a', 'audio/aac'
    ]
  ),
  (
    'video-renders',
    'video-renders',
    false,
    1073741824, -- 1GB ceiling for the final MP4 + thumbnail
    array['video/mp4', 'image/jpeg', 'image/png']
  ),
  (
    'video-template-assets',
    'video-template-assets',
    false,
    20971520, -- 20MB — preview images only
    array['image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do nothing;

-- ============================================================================
-- storage.objects RLS — defense in depth. The primary access path is signed
-- URLs issued by server-side code (service role) after application-level
-- validation, but these policies stop a signed-in user from hitting the
-- Storage REST API directly with their session token and reading/writing
-- another workspace's files.
-- ============================================================================

create policy video_project_assets_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'video-project-assets'
    and public.is_workspace_member((storage.foldername(name))[1]::uuid)
  );

create policy video_project_assets_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'video-project-assets'
    and public.can_edit_workspace((storage.foldername(name))[1]::uuid)
  );

create policy video_project_assets_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'video-project-assets'
    and public.can_edit_workspace((storage.foldername(name))[1]::uuid)
  );

create policy video_renders_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'video-renders'
    and public.is_workspace_member((storage.foldername(name))[1]::uuid)
  );

-- video-renders is written exclusively by the worker via the service-role
-- client (bypasses RLS) — no insert/update/delete policy for regular users.

create policy video_template_assets_select on storage.objects
  for select to authenticated
  using (bucket_id = 'video-template-assets');

-- video-template-assets is managed by admins/migrations only.
