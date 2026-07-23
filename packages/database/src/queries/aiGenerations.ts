import type { MovioSupabaseClient } from "../client.js";
import { unwrap } from "../errors.js";
import type { Tables, TablesInsert } from "../types/database.types.js";

export type AiGeneration = Tables<"ai_generations">;

export async function createAiGeneration(
  client: MovioSupabaseClient,
  input: TablesInsert<"ai_generations">,
): Promise<AiGeneration> {
  const result = await client.from("ai_generations").insert(input).select("*").single();
  return unwrap("createAiGeneration", result);
}
