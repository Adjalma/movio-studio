"use client";

import { useMemo, useState } from "react";
import { Player } from "@remotion/player";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { TEMPLATE_COMPONENTS } from "@movio-studio/video-compositions/registry";
import type { VideoTimeline, VideoTimelineScene } from "@movio-studio/video-types";
import { Button } from "@movio-studio/ui";

interface AssetPreview {
  id: string;
  kind: string;
  name: string;
  previewUrl: string | null;
}

const EFFECT_OPTIONS = ["none", "zoom-in", "zoom-out", "pan-left", "pan-right", "ken-burns"] as const;
const TRANSITION_OPTIONS = ["cut", "fade", "slide-left", "slide-up", "zoom"] as const;

/** Recomputes startMs for every scene from its position + duration. */
function recomputeStarts(scenes: VideoTimelineScene[]): { scenes: VideoTimelineScene[]; durationMs: number } {
  let cursor = 0;
  const next = scenes.map((scene) => {
    const withStart = { ...scene, startMs: cursor };
    cursor += scene.durationMs;
    return withStart;
  });
  return { scenes: next, durationMs: cursor };
}

export function TimelineEditor({
  projectId,
  initialTimeline,
  assets,
  hasTemplate,
}: {
  projectId: string;
  initialTimeline: VideoTimeline | null;
  assets: AssetPreview[];
  hasTemplate: boolean;
}) {
  const [timeline, setTimeline] = useState<VideoTimeline | null>(initialTimeline);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const assetUrls = useMemo(
    () =>
      Object.fromEntries(
        assets.filter((asset) => asset.previewUrl).map((asset) => [asset.id, asset.previewUrl as string]),
      ),
    [assets],
  );

  async function handleGenerate() {
    setIsGenerating(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/timeline/generate`, { method: "POST" });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.message ?? "Não foi possível gerar a timeline.");
      setTimeline(body.timeline.timeline as VideoTimeline);
      setIsDirty(false);
      setSaveStatus("idle");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao gerar timeline.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleSave() {
    if (!timeline) return;
    setIsSaving(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/timeline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timeline }),
      });
      setSaveStatus(response.ok ? "saved" : "error");
      if (response.ok) setIsDirty(false);
    } catch {
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  }

  function updateScene(sceneId: string, patch: Partial<VideoTimelineScene>) {
    if (!timeline) return;
    const patched = timeline.scenes.map((scene) => {
      if (scene.id !== sceneId) return scene;
      const merged = { ...scene, ...patch };
      // The editor only supports captions spanning the whole scene — keep
      // endMs in sync whenever duration changes.
      if (patch.durationMs !== undefined && merged.caption) {
        merged.caption = { ...merged.caption, endMs: merged.durationMs };
      }
      return merged;
    });
    const { scenes, durationMs } = recomputeStarts(patched);
    setTimeline({ ...timeline, canvas: { ...timeline.canvas, durationMs }, scenes });
    setIsDirty(true);
    setSaveStatus("idle");
  }

  function handleDragEnd(event: DragEndEvent) {
    if (!timeline) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = timeline.scenes.findIndex((scene) => scene.id === active.id);
    const newIndex = timeline.scenes.findIndex((scene) => scene.id === over.id);
    const { scenes, durationMs } = recomputeStarts(arrayMove(timeline.scenes, oldIndex, newIndex));
    setTimeline({ ...timeline, canvas: { ...timeline.canvas, durationMs }, scenes });
    setIsDirty(true);
    setSaveStatus("idle");
  }

  if (!timeline) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
        {!hasTemplate ? (
          <p className="text-sm text-slate-500">Escolha um template acima antes de gerar a timeline.</p>
        ) : (
          <>
            <p className="text-sm text-slate-500">Nenhuma timeline ainda.</p>
            <Button className="mt-3" onClick={handleGenerate} disabled={isGenerating}>
              {isGenerating ? "Gerando…" : "Gerar timeline a partir do template"}
            </Button>
            {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
          </>
        )}
      </div>
    );
  }

  const Composition = TEMPLATE_COMPONENTS[timeline.template.key];
  const durationInFrames = Math.max(Math.round((timeline.canvas.durationMs / 1000) * timeline.canvas.fps), 1);

  return (
    <div className="space-y-6">
      <div className="mx-auto w-[240px] overflow-hidden rounded-lg border border-slate-200 bg-black">
        <Player
          component={Composition}
          inputProps={{ timeline, assetUrls }}
          durationInFrames={durationInFrames}
          fps={timeline.canvas.fps}
          compositionWidth={timeline.canvas.width}
          compositionHeight={timeline.canvas.height}
          style={{ width: 240, height: 427 }}
          controls
          loop
        />
      </div>

      <div className="card p-4">
        <label htmlFor="voiceover-select" className="block text-sm font-medium text-slate-700">Narração</label>
        <select id="voiceover-select" className="mt-2 w-full rounded-lg border border-slate-200 p-2"
          value={timeline.audio.voiceoverAssetId ?? ""} onChange={(event) => {
            const value = event.target.value;
            setTimeline({ ...timeline, audio: { ...timeline.audio, voiceoverAssetId: value || undefined } });
            setIsDirty(true);
            setSaveStatus("idle");
          }}>
          <option value="">Sem narração</option>
          {assets.filter((asset) => asset.kind === "voiceover" || asset.kind === "audio").map((asset) => (
            <option key={asset.id} value={asset.id}>{asset.name}</option>
          ))}
        </select>
      </div>
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-slate-900">Cenas ({timeline.scenes.length})</h3>
        <div className="flex items-center gap-3">
          <SaveIndicator isSaving={isSaving} isDirty={isDirty} status={saveStatus} />
          <Button variant="secondary" onClick={handleGenerate} disabled={isGenerating}>
            {isGenerating ? "Gerando…" : "Regenerar do template"}
          </Button>
          <Button onClick={handleSave} disabled={isSaving || !isDirty}>
            Salvar
          </Button>
        </div>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <DndContext id="timeline-editor-dnd" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={timeline.scenes.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-3">
            {timeline.scenes.map((scene) => (
              <SceneCard
                key={scene.id}
                scene={scene}
                assetUrl={assetUrls[scene.assetId]}
                onChange={(patch) => updateScene(scene.id, patch)}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function SaveIndicator({
  isSaving,
  isDirty,
  status,
}: {
  isSaving: boolean;
  isDirty: boolean;
  status: "idle" | "saved" | "error";
}) {
  if (isSaving) return <span className="text-xs font-medium text-slate-400">Salvando…</span>;
  if (status === "saved" && !isDirty) return <span className="text-xs font-medium text-emerald-600">Salvo</span>;
  if (status === "error") return <span className="text-xs font-medium text-red-600">Erro ao salvar</span>;
  if (isDirty) return <span className="text-xs font-medium text-amber-600">Alterações não salvas</span>;
  return null;
}

function SceneCard({
  scene,
  assetUrl,
  onChange,
}: {
  scene: VideoTimelineScene;
  assetUrl: string | undefined;
  onChange: (patch: Partial<VideoTimelineScene>) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: scene.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="card flex gap-4 p-3"
    >
      <div
        {...attributes}
        {...listeners}
        className="flex h-20 w-20 shrink-0 cursor-grab items-center justify-center overflow-hidden rounded-md bg-slate-100 active:cursor-grabbing"
      >
        {scene.kind === "image" && assetUrl ? (
          <img src={assetUrl} alt="" className="h-full w-full object-cover" />
        ) : scene.kind === "video" && assetUrl ? (
          <video src={assetUrl} className="h-full w-full object-cover" muted />
        ) : (
          <span className="text-2xl">🎬</span>
        )}
      </div>

      <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="text-xs text-slate-500">
          Duração (s)
          <input
            type="number"
            min={0.5}
            step={0.5}
            value={scene.durationMs / 1000}
            onChange={(event) => onChange({ durationMs: Math.round(Number(event.target.value) * 1000) })}
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm"
          />
        </label>

        <label className="text-xs text-slate-500">
          Efeito
          <select
            value={scene.effect ?? "none"}
            onChange={(event) => onChange({ effect: event.target.value as VideoTimelineScene["effect"] })}
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm"
          >
            {EFFECT_OPTIONS.map((effect) => (
              <option key={effect} value={effect}>
                {effect}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs text-slate-500">
          Transição
          <select
            value={scene.transitionOut ?? "cut"}
            onChange={(event) =>
              onChange({ transitionOut: event.target.value as VideoTimelineScene["transitionOut"] })
            }
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm"
          >
            {TRANSITION_OPTIONS.map((transitionOut) => (
              <option key={transitionOut} value={transitionOut}>
                {transitionOut}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs text-slate-500 sm:col-span-1">
          Legenda
          <input
            type="text"
            value={scene.caption?.text ?? ""}
            placeholder="Sem legenda"
            maxLength={220}
            onChange={(event) =>
              onChange({
                caption: event.target.value
                  ? {
                      text: event.target.value,
                      style: scene.caption?.style ?? "default",
                      position: scene.caption?.position ?? "bottom",
                      startMs: 0,
                      endMs: scene.durationMs,
                    }
                  : undefined,
              })
            }
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm"
          />
        </label>
      </div>
    </li>
  );
}
