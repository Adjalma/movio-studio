import { randomUUID } from "node:crypto";
import {
  buildAssetStoragePath,
  countProjectAssets,
  getProject,
  MAX_ASSETS_PER_PROJECT,
  STORAGE_BUCKETS,
  validateAssetUpload,
} from "@movio-studio/database";
import { ApiError, ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { uploadRequestSchema } from "@/lib/validation/asset";
import { enforceRateLimit } from "@/lib/rateLimit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Step 1 of 2 for uploading an asset: validates kind/mime/size against the
 * limits in docs/security.md, checks the per-project asset cap, then issues
 * a Supabase Storage signed *upload* URL. The client uploads directly to
 * Storage with that URL/token (never through this server), then calls
 * POST .../assets/complete to register the row.
 */
export const POST = withApiRoute<RouteContext>(async (request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();
  await enforceRateLimit({ key: `upload-url:${user.id}`, limit: 30, windowSeconds: 60 });

  // getProject() relies on RLS to confirm the caller belongs to the
  // project's workspace — a 404 here already means "not yours or doesn't exist".
  const project = await getProject(supabase, projectId);

  const input = uploadRequestSchema.parse(await request.json());
  const validation = validateAssetUpload(input);
  if (!validation.valid) {
    throw new ApiError(400, "invalid_upload", validation.error ?? "Upload inválido.");
  }

  const assetCount = await countProjectAssets(supabase, projectId);
  if (assetCount >= MAX_ASSETS_PER_PROJECT) {
    throw new ApiError(
      400,
      "asset_limit_reached",
      `Limite de ${MAX_ASSETS_PER_PROJECT} arquivos por projeto atingido.`,
    );
  }

  const assetId = randomUUID();
  const path = buildAssetStoragePath({
    workspaceId: project.workspace_id,
    projectId,
    assetId,
    filename: input.filename,
  });

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from(STORAGE_BUCKETS.projectAssets)
    .createSignedUploadUrl(path);

  if (error || !data) {
    throw new ApiError(502, "storage_error", "Não foi possível iniciar o upload. Tente novamente.");
  }

  return jsonOk({
    assetId,
    bucket: STORAGE_BUCKETS.projectAssets,
    path: data.path,
    token: data.token,
    signedUrl: data.signedUrl,
  });
});
