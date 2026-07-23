-- Movio Studio — core schema (Fase 1)
-- Tables only. RLS + policies land in 20260720000003_rls_policies.sql,
-- triggers in 20260720000004_triggers.sql, so each migration stays small
-- and independently reviewable.

create extension if not exists pgcrypto;

-- ============================================================================
-- profiles — 1:1 extension of auth.users
-- ============================================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public-facing profile data for an authenticated user.';

-- ============================================================================
-- workspaces / workspace_members
-- ============================================================================
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  owner_id uuid not null references auth.users (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro', 'agency')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index workspace_members_user_id_idx on public.workspace_members (user_id);

-- ============================================================================
-- video_projects
-- ============================================================================
create table public.video_projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  created_by uuid not null references auth.users (id),
  title text not null check (char_length(title) between 1 and 200),
  description text,
  status text not null default 'draft' check (
    status in (
      'draft', 'ready', 'queued', 'preparing', 'rendering', 'uploading',
      'completed', 'failed', 'cancelled', 'archived'
    )
  ),
  objective text,
  target_audience text,
  tone text,
  language text not null default 'pt-BR',
  cta text,
  target_duration_seconds integer check (target_duration_seconds between 1 and 180),
  template_key text check (
    template_key in (
      'quick-list', 'explainer-broll', 'before-after', 'social-proof', 'product-showcase'
    )
  ),
  cover_asset_id uuid,
  timeline_version integer not null default 1,
  current_timeline jsonb,
  thumbnail_path text,
  render_path text,
  last_error_code text,
  last_error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  deleted_at timestamptz
);

create index video_projects_workspace_status_idx
  on public.video_projects (workspace_id, status, created_at desc);

-- ============================================================================
-- video_assets
-- ============================================================================
create table public.video_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null references public.video_projects (id) on delete cascade,
  uploaded_by uuid not null references auth.users (id),
  kind text not null check (kind in ('video', 'image', 'audio', 'voiceover', 'music', 'thumbnail')),
  original_filename text not null,
  storage_bucket text not null,
  storage_path text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0),
  duration_ms integer check (duration_ms >= 0),
  width integer check (width > 0),
  height integer check (height > 0),
  fps numeric check (fps > 0),
  has_audio boolean not null default false,
  sort_order integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

alter table public.video_projects
  add constraint video_projects_cover_asset_id_fkey
  foreign key (cover_asset_id) references public.video_assets (id) on delete set null;

create index video_assets_project_sort_idx on public.video_assets (project_id, sort_order);

-- ============================================================================
-- video_timelines — append-only versions of a project's timeline JSON
-- ============================================================================
create table public.video_timelines (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.video_projects (id) on delete cascade,
  version integer not null check (version > 0),
  timeline jsonb not null,
  created_by uuid references auth.users (id),
  source text not null check (source in ('manual', 'ai', 'template', 'system')),
  created_at timestamptz not null default now(),
  unique (project_id, version)
);

create index video_timelines_project_version_idx
  on public.video_timelines (project_id, version desc);

-- ============================================================================
-- video_render_jobs / video_render_logs
-- ============================================================================
create table public.video_render_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null references public.video_projects (id) on delete cascade,
  timeline_id uuid not null references public.video_timelines (id),
  queue_job_id text unique,
  status text not null default 'pending' check (
    status in (
      'pending', 'queued', 'processing', 'uploading', 'completed', 'failed',
      'retrying', 'cancelled'
    )
  ),
  progress integer not null default 0 check (progress between 0 and 100),
  attempt integer not null default 0 check (attempt >= 0),
  max_attempts integer not null default 3 check (max_attempts > 0),
  idempotency_key text not null unique,
  started_at timestamptz,
  finished_at timestamptz,
  cancel_requested_at timestamptz,
  output_storage_path text,
  thumbnail_storage_path text,
  output_metadata jsonb not null default '{}'::jsonb,
  error_code text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index video_render_jobs_project_created_idx
  on public.video_render_jobs (project_id, created_at desc);
create index video_render_jobs_status_created_idx
  on public.video_render_jobs (status, created_at asc);

create table public.video_render_logs (
  id bigint generated always as identity primary key,
  render_job_id uuid not null references public.video_render_jobs (id) on delete cascade,
  level text not null check (level in ('debug', 'info', 'warn', 'error')),
  event text not null,
  message text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index video_render_logs_job_created_idx
  on public.video_render_logs (render_job_id, created_at asc);

-- ============================================================================
-- video_templates — reference data, seeded in 20260720000005
-- ============================================================================
create table public.video_templates (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text,
  category text,
  composition_id text not null,
  preview_image_path text,
  default_timeline jsonb not null,
  config_schema jsonb not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- ai_generations
-- ============================================================================
create table public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid references public.video_projects (id) on delete set null,
  provider text not null,
  model text not null,
  feature text not null,
  input_summary jsonb,
  output jsonb,
  status text,
  error_message text,
  usage jsonb,
  created_at timestamptz not null default now()
);

create index ai_generations_workspace_created_idx
  on public.ai_generations (workspace_id, created_at desc);
