import { listProjectAssets, STORAGE_BUCKETS } from "@movio-studio/database";
import { ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const PREVIEW_URL_TTL_SECONDS = 3600;

export const GET = withApiRoute<RouteContext>(async (_request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const assets = await listProjectAssets(supabase, projectId);

  const admin = createSupabaseAdminClient();
  const assetsWithUrls = await Promise.all(
    assets.map(async (asset) => {
      const { data } = await admin.storage
        .from(STORAGE_BUCKETS.projectAssets)
        .createSignedUrl(asset.storage_path, PREVIEW_URL_TTL_SECONDS);
      return { ...asset, previewUrl: data?.signedUrl ?? null };
    }),
  );

  return jsonOk({ assets: assetsWithUrls });
});
