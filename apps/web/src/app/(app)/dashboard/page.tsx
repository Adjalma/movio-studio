import Link from "next/link";
import { Film } from "lucide-react";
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
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Olá, {workspace.name.split(" —")[0]} 👋
        </h1>
        <p className="mt-1 text-sm text-slate-500">Aqui está o resumo do seu espaço de trabalho.</p>
      </div>

      {needsAttention.length > 0 ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-sm font-medium text-red-800">
            {needsAttention.length} projeto(s) com falha precisam de atenção.
          </p>
        </div>
      ) : null}

      {inProgress.length > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Em andamento
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {inProgress.map((project) => (
              <Link key={project.id} href={`/projects/${project.id}/render`} className="card flex items-center justify-between px-4 py-3 transition-shadow hover:shadow-md">
                <span className="truncate text-sm font-medium text-slate-800">{project.title}</span>
                <ProjectStatusBadge status={project.status} />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            Projetos recentes
          </h2>
          <Link href="/projects" className="text-sm font-medium text-brand-accent hover:underline">
            Ver todos
          </Link>
        </div>

        {recentProjects.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-accent-light text-brand-accent">
              <Film size={22} />
            </div>
            <p className="text-sm text-slate-500">Você ainda não criou nenhum vídeo.</p>
            <Link href="/projects/new">
              <Button variant="secondary">Criar o primeiro vídeo</Button>
            </Link>
          </div>
        ) : (
          <div className="card divide-y divide-slate-100">
            {recentProjects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="flex items-center gap-4 px-4 py-3.5 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-slate-50"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                  <Film size={18} />
                </div>
                <span className="flex-1 truncate font-medium text-slate-900">{project.title}</span>
                <ProjectStatusBadge status={project.status} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
