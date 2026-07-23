import Link from "next/link";
import { notFound } from "next/navigation";
import { DatabaseQueryError, getProject, listTemplates } from "@movio-studio/database";
import { Button } from "@movio-studio/ui";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ProjectStatusBadge } from "@/components/ProjectStatusBadge";
import { ProjectEditForm } from "@/components/ProjectEditForm";
import { AssetManager } from "@/components/AssetManager";

interface ProjectPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  let project;
  try {
    project = await getProject(supabase, id);
  } catch (error) {
    if (error instanceof DatabaseQueryError && (error.code === "PGRST116" || error.code === "42501")) {
      notFound();
    }
    throw error;
  }

  const templates = await listTemplates(supabase);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{project.title}</h1>
          <p className="text-sm text-slate-500">
            Criado em {new Date(project.created_at).toLocaleDateString("pt-BR")}
          </p>
        </div>
        <ProjectStatusBadge status={project.status} />
      </div>

      <div className="mx-auto max-w-2xl">
        <ProjectEditForm
          project={project}
          templates={templates.map((t) => ({ key: t.key, name: t.name }))}
        />
      </div>

      <AssetManager projectId={project.id} />

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-slate-200 p-4 text-center">
          <p className="text-sm font-medium text-slate-700">Roteiro & timeline</p>
          <p className="text-xs text-slate-500">Storyboard, cenas e preview</p>
          <Link href={`/projects/${project.id}/timeline`}>
            <Button variant="secondary" size="sm">
              Abrir editor
            </Button>
          </Link>
        </div>
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-slate-200 p-4 text-center">
          <p className="text-sm font-medium text-slate-700">Render</p>
          <p className="text-xs text-slate-500">Gerar o MP4 final</p>
          <Link href={`/projects/${project.id}/render`}>
            <Button variant="secondary" size="sm">
              Abrir render
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
