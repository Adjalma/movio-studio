import Link from "next/link";
import { getLatestRenderJobForProject, getLatestTimeline, getProject } from "@movio-studio/database";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { RenderPanel } from "@/components/RenderPanel";

interface RenderPageProps {
  params: Promise<{ id: string }>;
}

export default async function RenderPage({ params }: RenderPageProps) {
  const { id: projectId } = await params;
  const supabase = await createSupabaseServerClient();

  const [project, timeline, renderJob] = await Promise.all([
    getProject(supabase, projectId),
    getLatestTimeline(supabase, projectId),
    getLatestRenderJobForProject(supabase, projectId),
  ]);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <Link href={`/projects/${projectId}`} className="text-sm text-slate-500 hover:text-slate-900">
          ← {project.title}
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Render</h1>
      </div>

      <RenderPanel projectId={projectId} hasTimeline={Boolean(timeline)} initialRenderJob={renderJob} />
    </div>
  );
}
