import { getAsset, softDeleteAsset, STORAGE_BUCKETS } from "@movio-studio/database";
import { ApiError, ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface RouteContext {
  params: Promise<{ id: string; assetId: string }>;
}

export const DELETE = withApiRoute<RouteContext>(async (_request, context) => {
  const { id: projectId, assetId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const asset = await getAsset(supabase, assetId);
  if (asset.project_id !== projectId) {
    throw new ApiError(404, "not_found", "Asset não encontrado neste projeto.");
  }

  const admin = createSupabaseAdminClient();
  await admin.storage.from(STORAGE_BUCKETS.projectAssets).remove([asset.storage_path]);

  await softDeleteAsset(supabase, assetId);

  return jsonOk({ ok: true });
});
