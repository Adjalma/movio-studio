import Link from "next/link";
import { getLatestTimeline, getProject, listProjectAssets, STORAGE_BUCKETS } from "@movio-studio/database";
import type { VideoTimeline } from "@movio-studio/video-types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { TimelineEditor } from "@/components/TimelineEditor";
import { ClientOnly } from "@/components/ClientOnly";
import { AiPlanPanel } from "@/components/AiPlanPanel";

interface TimelinePageProps {
  params: Promise<{ id: string }>;
}

const PREVIEW_URL_TTL_SECONDS = 3600;

export default async function TimelinePage({ params }: TimelinePageProps) {
  const { id: projectId } = await params;
  const supabase = await createSupabaseServerClient();

  const [project, assets, timelineRow] = await Promise.all([
    getProject(supabase, projectId),
    listProjectAssets(supabase, projectId),
    getLatestTimeline(supabase, projectId),
  ]);

  const admin = createSupabaseAdminClient();
  const assetsWithUrls = await Promise.all(
    assets.map(async (asset) => {
      const { data } = await admin.storage
        .from(STORAGE_BUCKETS.projectAssets)
        .createSignedUrl(asset.storage_path, PREVIEW_URL_TTL_SECONDS);
      return { id: asset.id, kind: asset.kind, name: asset.original_filename, previewUrl: data?.signedUrl ?? null };
    }),
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href={`/projects/${projectId}`} className="text-sm text-slate-500 hover:text-slate-900">
          ← {project.title}
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Roteiro & timeline</h1>
      </div>

      <AiPlanPanel projectId={projectId} />

      <ClientOnly>
      <TimelineEditor
        key={timelineRow?.id ?? "new"}
        projectId={projectId}
        initialTimeline={(timelineRow?.timeline as VideoTimeline | undefined) ?? null}
        assets={assetsWithUrls}
        hasTemplate={Boolean(project.template_key)}
      />
      </ClientOnly>
    </div>
  );
}
