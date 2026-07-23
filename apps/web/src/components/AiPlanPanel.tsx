"use client";

import { useState } from "react";
import { Button } from "@movio-studio/ui";

interface VideoPlan {
  title: string;
  hook: string;
  voiceoverScript?: string;
  cta: string;
  musicMoodSuggestion?: string;
  warnings: string[];
}

export function AiPlanPanel({ projectId }: { projectId: string }) {
  const [plan, setPlan] = useState<VideoPlan | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  async function handleGenerate() {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/generate-plan`, { method: "POST" });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.message ?? "Não foi possível gerar o roteiro.");
      setPlan(body.plan as VideoPlan);
      setIsOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao gerar roteiro.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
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
          {plan.voiceoverScript ? (
            <p>
              <span className="font-medium text-slate-700">Narração:</span> {plan.voiceoverScript}
            </p>
          ) : null}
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
          <p className="text-xs text-slate-400">
            Copie o gancho/CTA para as legendas das cenas no editor abaixo.
          </p>
        </div>
      ) : null}
    </div>
  );
}
