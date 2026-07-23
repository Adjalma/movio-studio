import { z } from "zod";

export const STORAGE_BUCKETS = {
  projectAssets: "video-project-assets",
  renders: "video-renders",
  templateAssets: "video-template-assets",
} as const;

export const videoAssetKindSchema = z.enum(["video", "image", "audio", "voiceover", "music", "thumbnail"]);
export type VideoAssetKind = z.infer<typeof videoAssetKindSchema>;

const MB = 1024 * 1024;

interface AssetKindRule {
  maxBytes: number;
  allowedMimeTypes: readonly string[];
}

/**
 * Limits from the master doc, seção 8: "vídeo: até 500MB", "imagem: até
 * 20MB", "áudio: até 100MB". Applies to video/image/audio kinds; the
 * derived kinds (voiceover, music, thumbnail) reuse the closest rule.
 */
export const ASSET_KIND_RULES: Record<VideoAssetKind, AssetKindRule> = {
  video: {
    maxBytes: 500 * MB,
    allowedMimeTypes: ["video/mp4", "video/quicktime", "video/webm", "video/x-m4v"],
  },
  image: {
    maxBytes: 20 * MB,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  },
  audio: {
    maxBytes: 100 * MB,
    allowedMimeTypes: ["audio/mpeg", "audio/wav", "audio/x-wav", "audio/mp4", "audio/x-m4a", "audio/aac"],
  },
  voiceover: {
    maxBytes: 100 * MB,
    allowedMimeTypes: ["audio/mpeg", "audio/wav", "audio/x-wav", "audio/mp4", "audio/x-m4a", "audio/aac"],
  },
  music: {
    maxBytes: 100 * MB,
    allowedMimeTypes: ["audio/mpeg", "audio/wav", "audio/x-wav", "audio/mp4", "audio/x-m4a", "audio/aac"],
  },
  thumbnail: {
    maxBytes: 20 * MB,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  },
};

export interface AssetUploadValidationResult {
  valid: boolean;
  error?: string;
}

export function validateAssetUpload(params: {
  kind: VideoAssetKind;
  mimeType: string;
  fileSizeBytes: number;
}): AssetUploadValidationResult {
  const rule = ASSET_KIND_RULES[params.kind];

  if (!rule.allowedMimeTypes.includes(params.mimeType)) {
    return { valid: false, error: `Tipo de arquivo "${params.mimeType}" não permitido para "${params.kind}".` };
  }
  if (params.fileSizeBytes <= 0) {
    return { valid: false, error: "Arquivo vazio." };
  }
  if (params.fileSizeBytes > rule.maxBytes) {
    const maxMb = Math.round(rule.maxBytes / MB);
    return { valid: false, error: `Arquivo excede o limite de ${maxMb}MB para "${params.kind}".` };
  }
  return { valid: true };
}

const SAFE_FILENAME_PATTERN = /[^a-zA-Z0-9._-]/g;

/** Strips anything that isn't a safe filename character — the path itself already scopes by UUID. */
export function sanitizeFilename(originalFilename: string): string {
  const base = originalFilename.trim().replace(SAFE_FILENAME_PATTERN, "_");
  return base.length > 0 ? base.slice(-150) : "file";
}

export function buildAssetStoragePath(params: {
  workspaceId: string;
  projectId: string;
  assetId: string;
  filename: string;
}): string {
  return `${params.workspaceId}/${params.projectId}/${params.assetId}/${sanitizeFilename(params.filename)}`;
}

export function buildRenderStoragePath(params: {
  workspaceId: string;
  projectId: string;
  renderJobId: string;
  filename: "video.mp4" | "thumbnail.jpg";
}): string {
  return `${params.workspaceId}/${params.projectId}/${params.renderJobId}/${params.filename}`;
}
