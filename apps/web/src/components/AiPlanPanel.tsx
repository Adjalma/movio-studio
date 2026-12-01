"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@movio-studio/ui";

interface VideoPlan {
  title: string;
  hook: string;
  voiceoverScript?: string;
  cta: string;
  musicMoodSuggestion?: string;
  warnings: string[];
  scenes: { assetId: string; durationMs: number; onScreenText?: string }[];
}

export function AiPlanPanel({ projectId }: { projectId: string }) {
  const [plan, setPlan] = useState<VideoPlan | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [script, setScript] = useState("");
  const [narrating, setNarrating] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const router = useRouter();

  async function applyPlan() {
    if (!plan) return;
    setApplying(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/timeline/apply-plan`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(plan),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.message ?? "Não foi possível aplicar o roteiro.");
      router.refresh();
      setIsOpen(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Falha ao aplicar roteiro."); }
    finally { setApplying(false); }
  }

  async function generateVoiceover() {
    setNarrating(true);
    setVoiceMessage(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/voiceover`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: script, language: "pt-BR" }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.message ?? "Não foi possível gerar a narração.");
      setVoiceMessage("Narração criada. Selecione-a no editor de timeline e salve.");
      router.refresh();
    } catch (err) {
      setVoiceMessage(err instanceof Error ? err.message : "Falha ao gerar narração.");
    } finally {
      setNarrating(false);
    }
  }

  async function handleGenerate() {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/generate-plan`, { method: "POST" });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.message ?? "Não foi possível gerar o roteiro.");
      setPlan(body.plan as VideoPlan);
      setScript(body.plan.voiceoverScript ?? "");
      setIsOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao gerar roteiro.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Roteiro (IA)</p>
          <p className="text-xs text-slate-500">
            Gera gancho, script e CTA sugeridos — você revisa antes de aplicar às cenas.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={handleGenerate} disabled={isLoading}>
          {isLoading ? "Gerando…" : "Gerar roteiro"}
        </Button>
      </div>

      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}

      {plan && isOpen ? (
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-sm">
          <p>
            <span className="font-medium text-slate-700">Título:</span> {plan.title}
          </p>
          <p>
            <span className="font-medium text-slate-700">Gancho:</span> {plan.hook}
          </p>
          <label className="block font-medium text-slate-700" htmlFor="voiceover-script">Narração (revise antes de enviar ao provedor)</label>
          <textarea id="voiceover-script" className="w-full rounded-lg border border-slate-200 p-2" rows={4} maxLength={4000} value={script} onChange={(event) => setScript(event.target.value)} />
          <Button variant="secondary" size="sm" onClick={generateVoiceover} disabled={narrating || !script.trim()}>
            {narrating ? "Gerando áudio…" : "Gerar narração TTS"}
          </Button>
          {voiceMessage ? <p role="status" className="text-sm text-slate-600">{voiceMessage}</p> : null}
          <p>
            <span className="font-medium text-slate-700">CTA:</span> {plan.cta}
          </p>
          {plan.warnings.length > 0 ? (
            <ul className="list-inside list-disc text-amber-600">
              {plan.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}
          <div className="space-y-2">
            <p className="font-medium text-slate-700">Cenas sugeridas</p>
            <ol className="list-inside list-decimal text-slate-600">
              {plan.scenes.map((scene, index) => (
                <li key={index}>{(scene.durationMs / 1000).toFixed(1)} s — {scene.onScreenText ?? "Sem legenda"}</li>
              ))}
            </ol>
            <Button onClick={applyPlan} disabled={applying}>
              {applying ? "Aplicando…" : "Aplicar roteiro como nova versão"}
            </Button>
            <p className="text-xs text-slate-400">A nova versão preserva versões anteriores; revise as cenas antes de renderizar.</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
