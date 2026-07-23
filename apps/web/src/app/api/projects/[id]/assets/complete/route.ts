import {
  buildAssetStoragePath,
  countProjectAssets,
  createAsset,
  getProject,
  STORAGE_BUCKETS,
  validateAssetUpload,
} from "@movio-studio/database";
import { ApiError, ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { probeAssetViaWorker } from "@/lib/probeAsset";
import { completeUploadSchema } from "@/lib/validation/asset";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const READ_URL_TTL_SECONDS = 300;

/**
 * Step 2 of 2: called after the client finishes PUTting the file to the
 * signed upload URL from .../upload-url. Confirms the object really landed
 * in Storage (HEAD on a fresh signed *read* URL — a client claiming success
 * isn't proof), best-effort probes it via the worker's ffprobe endpoint,
 * and registers the video_assets row.
 */
export const POST = withApiRoute<RouteContext>(async (request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const project = await getProject(supabase, projectId);
  const input = completeUploadSchema.parse(await request.json());

  const validation = validateAssetUpload(input);
  if (!validation.valid) {
    throw new ApiError(400, "invalid_upload", validation.error ?? "Upload inválido.");
  }

  const assetCount = await countProjectAssets(supabase, projectId);

  const path = buildAssetStoragePath({
    workspaceId: project.workspace_id,
    projectId,
    assetId: input.assetId,
    filename: input.filename,
  });

  const admin = createSupabaseAdminClient();
  const { data: signed, error: signError } = await admin.storage
    .from(STORAGE_BUCKETS.projectAssets)
    .createSignedUrl(path, READ_URL_TTL_SECONDS);

  if (signError || !signed) {
    throw new ApiError(502, "storage_error", "Não foi possível verificar o upload.");
  }

  const headResponse = await fetch(signed.signedUrl, { method: "HEAD" }).catch(() => null);
  if (!headResponse?.ok) {
    throw new ApiError(400, "upload_not_found", "O upload não foi encontrado. Tente enviar novamente.");
  }

  const probe = await probeAssetViaWorker(signed.signedUrl);

  const asset = await createAsset(supabase, {
    id: input.assetId,
    workspace_id: project.workspace_id,
    project_id: projectId,
    uploaded_by: user.id,
    kind: input.kind,
    original_filename: input.filename,
    storage_bucket: STORAGE_BUCKETS.projectAssets,
    storage_path: path,
    mime_type: input.mimeType,
    file_size_bytes: input.fileSizeBytes,
    duration_ms: probe?.durationMs ?? null,
    width: probe?.width ?? null,
    height: probe?.height ?? null,
    fps: probe?.fps ?? null,
    has_audio: probe?.hasAudio ?? false,
    sort_order: assetCount,
    metadata: probe ? { ...probe } : {},
  });

  return jsonOk({ asset }, { status: 201 });
});
