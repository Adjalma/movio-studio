"use server";

import { redirect } from "next/navigation";
import { createProject } from "@movio-studio/database";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspace";
import { createProjectSchema } from "@/lib/validation/project";

export interface CreateProjectFormState {
  error?: string;
}

export async function createProjectAction(
  _prevState: CreateProjectFormState,
  formData: FormData,
): Promise<CreateProjectFormState> {
  const parsed = createProjectSchema.safeParse({
    title: formData.get("title"),
    objective: formData.get("objective") || undefined,
    targetAudience: formData.get("targetAudience") || undefined,
    tone: formData.get("tone") || undefined,
    cta: formData.get("cta") || undefined,
    targetDurationSeconds: formData.get("targetDurationSeconds") || undefined,
    templateKey: formData.get("templateKey") || undefined,
    language: formData.get("language") || "pt-BR",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const workspace = await getCurrentWorkspace(supabase);

  const project = await createProject(supabase, {
    workspace_id: workspace.id,
    created_by: user.id,
    title: parsed.data.title,
    objective: parsed.data.objective ?? null,
    target_audience: parsed.data.targetAudience ?? null,
    tone: parsed.data.tone ?? null,
    language: parsed.data.language,
    cta: parsed.data.cta ?? null,
    target_duration_seconds: parsed.data.targetDurationSeconds ?? null,
    template_key: parsed.data.templateKey ?? null,
  });

  redirect(`/projects/${project.id}`);
}
