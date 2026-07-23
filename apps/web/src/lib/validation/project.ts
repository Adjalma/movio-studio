import { z } from "zod";
import { templateKeySchema } from "@movio-studio/video-types";

export const projectStatusSchema = z.enum([
  "draft",
  "ready",
  "queued",
  "preparing",
  "rendering",
  "uploading",
  "completed",
  "failed",
  "cancelled",
  "archived",
]);

export const createProjectSchema = z.object({
  title: z.string().trim().min(1, "Título é obrigatório.").max(200),
  description: z.string().trim().max(2000).optional(),
  objective: z.string().trim().max(500).optional(),
  targetAudience: z.string().trim().max(500).optional(),
  tone: z.string().trim().max(200).optional(),
  language: z.string().trim().min(2).max(10).default("pt-BR"),
  cta: z.string().trim().max(200).optional(),
  targetDurationSeconds: z.coerce.number().int().positive().max(180).optional(),
  templateKey: templateKeySchema.optional(),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.partial().extend({
  status: projectStatusSchema.optional(),
});
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const listProjectsQuerySchema = z.object({
  status: projectStatusSchema.optional(),
  search: z.string().trim().max(200).optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  offset: z.coerce.number().int().nonnegative().optional(),
});
