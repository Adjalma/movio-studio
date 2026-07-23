import Link from "next/link";
import { Film } from "lucide-react";
import { listProjects } from "@movio-studio/database";
import { Button } from "@movio-studio/ui";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspace";
import { ProjectStatusBadge } from "@/components/ProjectStatusBadge";
import { ProjectFilters } from "@/components/ProjectFilters";
import { ProjectRowActions } from "@/components/ProjectRowActions";
import { projectStatusSchema } from "@/lib/validation/project";

interface ProjectsPageProps {
  searchParams: Promise<{ status?: string; search?: string }>;
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const params = await searchParams;
  const status = projectStatusSchema.safeParse(params.status);

  const supabase = await createSupabaseServerClient();
  const workspace = await getCurrentWorkspace(supabase);
  const projects = await listProjects(supabase, workspace.id, {
    status: status.success ? status.data : undefined,
    search: params.search,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Projetos</h1>
          <p className="mt-1 text-sm text-slate-500">{projects.length} projeto(s)</p>
        </div>
        <Link href="/projects/new">
          <Button>Criar vídeo</Button>
        </Link>
      </div>

      <ProjectFilters currentStatus={params.status ?? ""} currentSearch={params.search ?? ""} />

      {projects.length === 0 ? (
        <div className="card px-6 py-16 text-center">
          <p className="text-sm text-slate-500">Nenhum projeto encontrado.</p>
        </div>
      ) : (
        <div className="card divide-y divide-slate-100">
          {projects.map((project) => (
            <div key={project.id} className="flex items-center gap-4 px-4 py-3.5 first:rounded-t-2xl last:rounded-b-2xl hover:bg-slate-50">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                <Film size={18} />
              </div>
              <Link href={`/projects/${project.id}`} className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">{project.title}</p>
                <p className="text-xs text-slate-500">
                  {project.template_key ?? "sem template"} · atualizado em{" "}
                  {new Date(project.updated_at).toLocaleDateString("pt-BR")}
                </p>
              </Link>
              <div className="flex items-center gap-3">
                <ProjectStatusBadge status={project.status} />
                <ProjectRowActions projectId={project.id} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
