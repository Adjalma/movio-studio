import { createProject, listProjects } from "@movio-studio/database";
import { ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspace";
import { createProjectSchema, listProjectsQuerySchema } from "@/lib/validation/project";

export const GET = withApiRoute(async (request) => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const workspace = await getCurrentWorkspace(supabase);
  const { searchParams } = new URL(request.url);
  const query = listProjectsQuerySchema.parse({
    status: searchParams.get("status") ?? undefined,
    search: searchParams.get("search") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
    offset: searchParams.get("offset") ?? undefined,
  });

  const projects = await listProjects(supabase, workspace.id, query);
  return jsonOk({ projects });
});

export const POST = withApiRoute(async (request) => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const workspace = await getCurrentWorkspace(supabase);
  const input = createProjectSchema.parse(await request.json());

  const project = await createProject(supabase, {
    workspace_id: workspace.id,
    created_by: user.id,
    title: input.title,
    description: input.description ?? null,
    objective: input.objective ?? null,
    target_audience: input.targetAudience ?? null,
    tone: input.tone ?? null,
    language: input.language,
    cta: input.cta ?? null,
    target_duration_seconds: input.targetDurationSeconds ?? null,
    template_key: input.templateKey ?? null,
  });

  return jsonOk({ project }, { status: 201 });
});
