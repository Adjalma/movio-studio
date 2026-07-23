import { z } from "zod";

export const videoProjectStatusValues = [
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
] as const;

export const videoProjectStatusSchema = z.enum(videoProjectStatusValues);
export type VideoProjectStatus = z.infer<typeof videoProjectStatusSchema>;

export const videoRenderJobStatusValues = [
  "pending",
  "queued",
  "processing",
  "uploading",
  "completed",
  "failed",
  "retrying",
  "cancelled",
] as const;

export const videoRenderJobStatusSchema = z.enum(videoRenderJobStatusValues);
export type VideoRenderJobStatus = z.infer<typeof videoRenderJobStatusSchema>;

export const videoAssetKindValues = [
  "video",
  "image",
  "audio",
  "voiceover",
  "music",
  "thumbnail",
] as const;

export const videoAssetKindSchema = z.enum(videoAssetKindValues);
export type VideoAssetKind = z.infer<typeof videoAssetKindSchema>;

export const workspaceMemberRoleValues = ["owner", "admin", "editor", "viewer"] as const;

export const workspaceMemberRoleSchema = z.enum(workspaceMemberRoleValues);
export type WorkspaceMemberRole = z.infer<typeof workspaceMemberRoleSchema>;

/**
 * Terminal states a render job cannot transition out of.
 * Used by the worker/API to reject invalid status transitions.
 */
export const terminalRenderJobStatuses: ReadonlySet<VideoRenderJobStatus> = new Set([
  "completed",
  "failed",
  "cancelled",
]);

const allowedRenderJobTransitions: Record<VideoRenderJobStatus, VideoRenderJobStatus[]> = {
  pending: ["queued", "cancelled", "failed"],
  queued: ["processing", "cancelled", "failed"],
  processing: ["uploading", "retrying", "failed", "cancelled"],
  uploading: ["completed", "retrying", "failed"],
  retrying: ["queued", "processing", "failed", "cancelled"],
  completed: [],
  failed: [],
  cancelled: [],
};

export function canTransitionRenderJobStatus(
  from: VideoRenderJobStatus,
  to: VideoRenderJobStatus,
): boolean {
  return allowedRenderJobTransitions[from].includes(to);
}
