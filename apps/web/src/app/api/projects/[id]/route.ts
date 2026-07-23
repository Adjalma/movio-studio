import { getProject, softDeleteProject, updateProject } from "@movio-studio/database";
import { ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateProjectSchema } from "@/lib/validation/project";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const GET = withApiRoute<RouteContext>(async (_request, context) => {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const project = await getProject(supabase, id);
  return jsonOk({ project });
});

export const PATCH = withApiRoute<RouteContext>(async (request, context) => {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const input = updateProjectSchema.parse(await request.json());

  const project = await updateProject(supabase, id, {
    ...(input.title !== undefined && { title: input.title }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.objective !== undefined && { objective: input.objective }),
    ...(input.targetAudience !== undefined && { target_audience: input.targetAudience }),
    ...(input.tone !== undefined && { tone: input.tone }),
    ...(input.language !== undefined && { language: input.language }),
    ...(input.cta !== undefined && { cta: input.cta }),
    ...(input.targetDurationSeconds !== undefined && {
      target_duration_seconds: input.targetDurationSeconds,
    }),
    ...(input.templateKey !== undefined && { template_key: input.templateKey }),
    ...(input.status !== undefined && { status: input.status }),
  });

  return jsonOk({ project });
});

export const DELETE = withApiRoute<RouteContext>(async (_request, context) => {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  await softDeleteProject(supabase, id);
  return jsonOk({ ok: true });
});
