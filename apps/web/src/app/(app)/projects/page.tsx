import Link from "next/link";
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
        <h1 className="text-2xl font-bold text-slate-900">Projetos</h1>
        <Link href="/projects/new">
          <Button>Criar vídeo</Button>
        </Link>
      </div>

      <ProjectFilters
        currentStatus={params.status ?? ""}
        currentSearch={params.search ?? ""}
      />

      {projects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center">
          <p className="text-sm text-slate-500">Nenhum projeto encontrado.</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {projects.map((project) => (
            <li key={project.id} className="flex items-center justify-between px-4 py-3">
              <Link href={`/projects/${project.id}`} className="flex-1">
                <p className="font-medium text-slate-900">{project.title}</p>
                <p className="text-xs text-slate-500">
                  {project.template_key ?? "sem template"} · atualizado em{" "}
                  {new Date(project.updated_at).toLocaleDateString("pt-BR")}
                </p>
              </Link>
              <div className="flex items-center gap-3">
                <ProjectStatusBadge status={project.status} />
                <ProjectRowActions projectId={project.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
