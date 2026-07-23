import { reorderAssets } from "@movio-studio/database";
import { ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { reorderAssetsSchema } from "@/lib/validation/asset";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const PATCH = withApiRoute<RouteContext>(async (request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const { assetIds } = reorderAssetsSchema.parse(await request.json());
  await reorderAssets(supabase, projectId, assetIds);

  return jsonOk({ ok: true });
});
