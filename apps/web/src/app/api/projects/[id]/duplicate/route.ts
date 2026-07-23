import { duplicateProject } from "@movio-studio/database";
import { ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const POST = withApiRoute<RouteContext>(async (_request, context) => {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const project = await duplicateProject(supabase, id, user.id);
  return jsonOk({ project }, { status: 201 });
});
