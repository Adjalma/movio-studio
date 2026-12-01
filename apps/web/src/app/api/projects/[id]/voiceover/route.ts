import { randomUUID } from "node:crypto";
import { createHttpTtsProvider, ttsSynthesizeInputSchema } from "@movio-studio/ai";
import { buildAssetStoragePath, countProjectAssets, createAsset, getProject, listWorkspaceMembers, MAX_ASSETS_PER_PROJECT, STORAGE_BUCKETS } from "@movio-studio/database";
import { ApiError, ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { serverEnv } from "@/env.server";
import { enforceRateLimit } from "@/lib/rateLimit";

export const POST = withApiRoute<{ params: Promise<{ id: string }> }>(async (request, context) => {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();
  const project = await getProject(supabase, id);
  const member = (await listWorkspaceMembers(supabase, project.workspace_id)).find((m) => m.user_id === user.id);
  if (!member || !["owner", "admin", "editor"].includes(member.role)) throw ApiErrors.forbidden();
  const input = ttsSynthesizeInputSchema.parse(await request.json());
  const provider = serverEnv.TTS_PROVIDER;
  const apiKey = provider === "openai" ? serverEnv.OPENAI_TTS_API_KEY : serverEnv.ELEVENLABS_API_KEY;
  if (!provider || !apiKey) throw new ApiError(503, "tts_not_configured", "Configure um provedor de narração no servidor.");
  await enforceRateLimit({ key: `voiceover:${user.id}`, limit: 5, windowSeconds: 60 });
  const assetCount = await countProjectAssets(supabase, id);
  if (assetCount >= MAX_ASSETS_PER_PROJECT) throw new ApiError(400, "asset_limit", "Limite de mídias do projeto atingido.");
  const assetId = randomUUID();
  const filename = "narracao.mp3";
  const storagePath = buildAssetStoragePath({ workspaceId: project.workspace_id, projectId: id, assetId, filename });
  const bucket = createSupabaseAdminClient().storage.from(STORAGE_BUCKETS.projectAssets);
  let uploaded = false;
  let size = 0;
  try {
    await createHttpTtsProvider({ provider, apiKey, store: async (audio, contentType) => {
      size = audio.byteLength;
      const { error } = await bucket.upload(storagePath, Buffer.from(audio), { contentType, upsert: false });
      if (error) throw new Error("Voiceover storage unavailable.");
      uploaded = true;
      return storagePath;
    } }).synthesize({ ...input, language: project.language });
    const asset = await createAsset(supabase, {
      id: assetId, workspace_id: project.workspace_id, project_id: id, uploaded_by: user.id,
      kind: "voiceover", original_filename: filename, storage_bucket: STORAGE_BUCKETS.projectAssets,
      storage_path: storagePath, mime_type: "audio/mpeg", file_size_bytes: size, has_audio: true,
      sort_order: assetCount, metadata: { generated: true, provider },
    });
    return jsonOk({ asset }, { status: 201 });
  } catch {
    if (uploaded) await bucket.remove([storagePath]).catch(() => undefined);
    throw new ApiError(502, "tts_failed", "Não foi possível gerar a narração. Verifique o provedor e tente novamente.");
  }
});
