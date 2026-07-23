import Link from "next/link";
import { listProjects } from "@movio-studio/database";
import { Button } from "@movio-studio/ui";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspace";
import { ProjectStatusBadge } from "@/components/ProjectStatusBadge";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const workspace = await getCurrentWorkspace(supabase);
  const recentProjects = await listProjects(supabase, workspace.id, { limit: 5 });

  const inProgress = recentProjects.filter((p) =>
    ["queued", "preparing", "rendering", "uploading"].includes(p.status),
  );
  const needsAttention = recentProjects.filter((p) => p.status === "failed");

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">{workspace.name}</p>
        </div>
        <Link href="/projects/new">
          <Button>Criar vídeo</Button>
        </Link>
      </div>

      {needsAttention.length > 0 ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">
            {needsAttention.length} projeto(s) com falha precisam de atenção.
          </p>
        </div>
      ) : null}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Projetos recentes</h2>
          <Link href="/projects" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            Ver todos
          </Link>
        </div>

        {recentProjects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center">
            <p className="text-sm text-slate-500">Você ainda não criou nenhum vídeo.</p>
            <Link href="/projects/new" className="mt-3 inline-block">
              <Button variant="secondary">Criar o primeiro vídeo</Button>
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {recentProjects.map((project) => (
              <li key={project.id}>
                <Link
                  href={`/projects/${project.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-slate-50"
                >
                  <span className="font-medium text-slate-900">{project.title}</span>
                  <ProjectStatusBadge status={project.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Em andamento</h2>
        {inProgress.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhum render em andamento no momento.</p>
        ) : (
          <ul className="space-y-2">
            {inProgress.map((project) => (
              <li key={project.id} className="text-sm text-slate-700">
                {project.title} — <ProjectStatusBadge status={project.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
