import { getLatestRenderJobForProject, STORAGE_BUCKETS } from "@movio-studio/database";
import { ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const DOWNLOAD_URL_TTL_SECONDS = 3600;

export const GET = withApiRoute<RouteContext>(async (_request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const renderJob = await getLatestRenderJobForProject(supabase, projectId);

  let videoUrl: string | null = null;
  let thumbnailUrl: string | null = null;

  if (renderJob?.status === "completed" && renderJob.output_storage_path) {
    const admin = createSupabaseAdminClient();
    const [video, thumbnail] = await Promise.all([
      admin.storage.from(STORAGE_BUCKETS.renders).createSignedUrl(renderJob.output_storage_path, DOWNLOAD_URL_TTL_SECONDS),
      renderJob.thumbnail_storage_path
        ? admin.storage.from(STORAGE_BUCKETS.renders).createSignedUrl(renderJob.thumbnail_storage_path, DOWNLOAD_URL_TTL_SECONDS)
        : Promise.resolve({ data: null }),
    ]);
    videoUrl = video.data?.signedUrl ?? null;
    thumbnailUrl = thumbnail.data?.signedUrl ?? null;
  }

  return jsonOk({ renderJob, videoUrl, thumbnailUrl });
});
