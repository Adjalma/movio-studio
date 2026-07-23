"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@movio-studio/ui";
import type { VideoRenderJob } from "@movio-studio/database";
import { ProjectStatusBadge } from "./ProjectStatusBadge";

const ACTIVE_STATUSES = new Set(["pending", "queued", "processing", "uploading", "retrying"]);
const POLL_INTERVAL_MS = 2000;

export function RenderPanel({
  projectId,
  hasTimeline,
  initialRenderJob,
}: {
  projectId: string;
  hasTimeline: boolean;
  initialRenderJob: VideoRenderJob | null;
}) {
  const [job, setJob] = useState<VideoRenderJob | null>(initialRenderJob);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isActive = job ? ACTIVE_STATUSES.has(job.status) : false;

  const poll = useCallback(async () => {
    const response = await fetch(`/api/projects/${projectId}/render-status`);
    if (response.ok) {
      const body = (await response.json()) as { renderJob: VideoRenderJob | null; videoUrl: string | null };
      setJob(body.renderJob);
      setVideoUrl(body.videoUrl);
    }
  }, [projectId]);

  useEffect(() => {
    if (initialRenderJob?.status === "completed") poll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isActive) {
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }
    pollRef.current = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [isActive, poll]);

  async function handleStart() {
    setIsSubmitting(true);
    setError(null);
    setVideoUrl(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/render`, { method: "POST" });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.message ?? "Não foi possível iniciar o render.");
      setJob(body.renderJob as VideoRenderJob);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao iniciar render.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCancel() {
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/render/cancel`, { method: "POST" });
      const body = await response.json().catch(() => null);
      if (response.ok) setJob(body.renderJob as VideoRenderJob);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRetry() {
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/render/retry`, { method: "POST" });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.message ?? "Não foi possível tentar novamente.");
      setJob(body.renderJob as VideoRenderJob);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao tentar novamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!hasTimeline) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
        <p className="text-sm text-slate-500">Gere e salve uma timeline antes de renderizar.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
      {job ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Status</span>
            <ProjectStatusBadge status={job.status} />
          </div>

          {isActive ? (
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-slate-900 transition-all"
                style={{ width: `${job.progress}%` }}
              />
            </div>
          ) : null}

          {job.status === "failed" && job.error_message ? (
            <p className="text-sm text-red-600">{job.error_message}</p>
          ) : null}

          {job.status === "completed" && videoUrl ? (
            <div className="space-y-2">
              <video src={videoUrl} controls className="w-full max-w-[240px] rounded-md" />
              <a href={videoUrl} download className="block text-sm font-medium text-slate-900 underline">
                Baixar vídeo
              </a>
            </div>
          ) : null}

          <div className="flex gap-2">
            {isActive ? (
              <Button variant="destructive" onClick={handleCancel} disabled={isSubmitting}>
                Cancelar
              </Button>
            ) : job.status === "failed" ? (
              <Button onClick={handleRetry} disabled={isSubmitting}>
                Tentar novamente
              </Button>
            ) : job.status === "completed" ? (
              <Button onClick={handleStart} disabled={isSubmitting}>
                Renderizar novamente
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <Button onClick={handleStart} disabled={isSubmitting}>
          {isSubmitting ? "Iniciando…" : "Renderizar vídeo"}
        </Button>
      )}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
