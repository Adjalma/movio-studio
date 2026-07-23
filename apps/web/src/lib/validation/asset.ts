import { z } from "zod";
import { videoAssetKindSchema } from "@movio-studio/database";

export const uploadRequestSchema = z.object({
  kind: videoAssetKindSchema,
  filename: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(1).max(150),
  fileSizeBytes: z.number().int().positive(),
});
export type UploadRequestInput = z.infer<typeof uploadRequestSchema>;

export const completeUploadSchema = uploadRequestSchema.extend({
  assetId: z.string().uuid(),
});

export const reorderAssetsSchema = z.object({
  assetIds: z.array(z.string().uuid()).min(1).max(30),
});
