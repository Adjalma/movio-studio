"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { VideoAsset, VideoAssetKind } from "@movio-studio/database";
import { clientEnv } from "@/env.client";
import { uploadFileToSignedUrl } from "@/lib/uploadToSignedUrl";

type AssetWithPreview = VideoAsset & { previewUrl: string | null };

interface UploadingFile {
  key: string;
  filename: string;
  progress: number;
  status: "uploading" | "processing" | "error";
  error?: string;
}

const MAX_ASSETS_PER_PROJECT = 30;

function detectKind(file: File): VideoAssetKind | null {
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("audio/")) return "audio";
  return null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(ms: number | null): string | null {
  if (!ms) return null;
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function AssetManager({ projectId }: { projectId: string }) {
  const [assets, setAssets] = useState<AssetWithPreview[]>([]);
  const [uploads, setUploads] = useState<UploadingFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const loadAssets = useCallback(async () => {
    const response = await fetch(`/api/projects/${projectId}/assets`);
    if (response.ok) {
      const data = (await response.json()) as { assets: AssetWithPreview[] };
      setAssets(data.assets);
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const uploadFile = useCallback(
    async (file: File) => {
      const kind = detectKind(file);
      const key = `${file.name}-${file.size}-${Date.now()}`;

      if (!kind) {
        setUploads((prev) => [
          ...prev,
          { key, filename: file.name, progress: 0, status: "error", error: "Tipo de arquivo não suportado." },
        ]);
        return;
      }

      setUploads((prev) => [...prev, { key, filename: file.name, progress: 0, status: "uploading" }]);

      try {
        const uploadUrlResponse = await fetch(`/api/projects/${projectId}/assets/upload-url`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind,
            filename: file.name,
            mimeType: file.type,
            fileSizeBytes: file.size,
          }),
        });

        if (!uploadUrlResponse.ok) {
          const body = (await uploadUrlResponse.json().catch(() => null)) as { message?: string } | null;
          throw new Error(body?.message ?? "Não foi possível iniciar o upload.");
        }

        const { assetId, signedUrl } = (await uploadUrlResponse.json()) as {
          assetId: string;
          signedUrl: string;
        };

        await uploadFileToSignedUrl({
          signedUrl,
          file,
          anonKey: clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
          onProgress: (percent) => {
            setUploads((prev) => prev.map((u) => (u.key === key ? { ...u, progress: percent } : u)));
          },
        });

        setUploads((prev) => prev.map((u) => (u.key === key ? { ...u, status: "processing" } : u)));

        const completeResponse = await fetch(`/api/projects/${projectId}/assets/complete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assetId,
            kind,
            filename: file.name,
            mimeType: file.type,
            fileSizeBytes: file.size,
          }),
        });

        if (!completeResponse.ok) {
          const body = (await completeResponse.json().catch(() => null)) as { message?: string } | null;
          throw new Error(body?.message ?? "Não foi possível registrar o arquivo enviado.");
        }

        setUploads((prev) => prev.filter((u) => u.key !== key));
        await loadAssets();
      } catch (error) {
        setUploads((prev) =>
          prev.map((u) =>
            u.key === key
              ? { ...u, status: "error", error: error instanceof Error ? error.message : "Falha no upload." }
              : u,
          ),
        );
      }
    },
    [projectId, loadAssets],
  );

  function handleFiles(fileList: FileList | null) {
    if (!fileList) return;
    const remainingSlots = MAX_ASSETS_PER_PROJECT - assets.length - uploads.length;
    const files = Array.from(fileList).slice(0, Math.max(remainingSlots, 0));
    for (const file of files) uploadFile(file);
  }

  async function handleDelete(assetId: string) {
    if (!window.confirm("Remover este arquivo do projeto?")) return;
    setAssets((prev) => prev.filter((a) => a.id !== assetId));
    await fetch(`/api/projects/${projectId}/assets/${assetId}`, { method: "DELETE" });
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = assets.findIndex((a) => a.id === active.id);
    const newIndex = assets.findIndex((a) => a.id === over.id);
    const reordered = arrayMove(assets, oldIndex, newIndex);
    setAssets(reordered);

    await fetch(`/api/projects/${projectId}/assets/reorder`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assetIds: reordered.map((a) => a.id) }),
    });
  }

  const totalCount = assets.length + uploads.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Mídias</h2>
        <span className="text-xs text-slate-500">
          {totalCount}/{MAX_ASSETS_PER_PROJECT}
        </span>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDraggingOver(false);
          handleFiles(event.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
          isDraggingOver ? "border-brand-accent bg-brand-accent-light" : "border-slate-300 hover:border-slate-400"
        }`}
      >
        <p className="text-sm text-slate-600">Arraste fotos, vídeos ou áudio aqui, ou clique para escolher</p>
        <p className="mt-1 text-xs text-slate-400">Vídeo até 500MB · Imagem até 20MB · Áudio até 100MB</p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="video/*,image/*,audio/*"
          className="hidden"
          onChange={(event) => {
            handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

      {uploads.length > 0 ? (
        <ul className="space-y-2">
          {uploads.map((upload) => (
            <li key={upload.key} className="rounded-md border border-slate-200 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="truncate text-slate-700">{upload.filename}</span>
                <span className="text-xs text-slate-400">
                  {upload.status === "error"
                    ? "Erro"
                    : upload.status === "processing"
                      ? "Processando…"
                      : `${upload.progress}%`}
                </span>
              </div>
              {upload.status === "error" ? (
                <p className="mt-1 text-xs text-red-600">{upload.error}</p>
              ) : (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-slate-900 transition-all"
                    style={{ width: `${upload.status === "processing" ? 100 : upload.progress}%` }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-slate-400">Carregando…</p>
      ) : assets.length === 0 && uploads.length === 0 ? (
        <p className="text-sm text-slate-400">Nenhum arquivo enviado ainda.</p>
      ) : (
        <DndContext id="asset-manager-dnd" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={assets.map((a) => a.id)} strategy={rectSortingStrategy}>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {assets.map((asset) => (
                <AssetCard key={asset.id} asset={asset} onDelete={() => handleDelete(asset.id)} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

function AssetCard({ asset, onDelete }: { asset: AssetWithPreview; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: asset.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const duration = formatDuration(asset.duration_ms);

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white"
    >
      <div
        {...attributes}
        {...listeners}
        className="flex aspect-square cursor-grab items-center justify-center bg-slate-100 active:cursor-grabbing"
      >
        {asset.kind === "image" && asset.previewUrl ? (
          <img src={asset.previewUrl} alt={asset.original_filename} className="h-full w-full object-cover" />
        ) : asset.kind === "video" && asset.previewUrl ? (
          <video src={asset.previewUrl} className="h-full w-full object-cover" muted />
        ) : (
          <span className="text-3xl">{asset.kind === "audio" ? "🎵" : "📄"}</span>
        )}
      </div>
      <button
        type="button"
        onClick={onDelete}
        className="absolute right-1 top-1 hidden h-6 w-6 items-center justify-center rounded-full bg-black/60 text-xs text-white group-hover:flex"
        aria-label="Remover"
      >
        ×
      </button>
      <div className="p-2">
        <p className="truncate text-xs font-medium text-slate-700">{asset.original_filename}</p>
        <p className="text-[11px] text-slate-400">
          {formatBytes(asset.file_size_bytes)}
          {duration ? ` · ${duration}` : ""}
        </p>
      </div>
    </li>
  );
}
