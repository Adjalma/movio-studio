import { listTemplates } from "@movio-studio/database";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NewProjectForm } from "@/components/NewProjectForm";

export default async function NewProjectPage() {
  const supabase = await createSupabaseServerClient();
  const templates = await listTemplates(supabase);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Criar vídeo</h1>
        <p className="text-sm text-slate-500">
          Comece com as informações básicas — você poderá enviar mídias, gerar o roteiro e editar a
          timeline nos próximos passos.
        </p>
      </div>

      <NewProjectForm templates={templates.map((t) => ({ key: t.key, name: t.name }))} />
    </div>
  );
}
