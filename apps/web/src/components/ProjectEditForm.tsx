"use client";

import { useEffect, useRef, useState } from "react";
import type { VideoProject } from "@movio-studio/database";

type SaveStatus = "idle" | "saving" | "saved" | "error";

interface FormValues {
  title: string;
  objective: string;
  targetAudience: string;
  tone: string;
  cta: string;
  targetDurationSeconds: string;
  templateKey: string;
}

function toFormValues(project: VideoProject): FormValues {
  return {
    title: project.title,
    objective: project.objective ?? "",
    targetAudience: project.target_audience ?? "",
    tone: project.tone ?? "",
    cta: project.cta ?? "",
    targetDurationSeconds: project.target_duration_seconds?.toString() ?? "",
    templateKey: project.template_key ?? "",
  };
}

const AUTOSAVE_DEBOUNCE_MS = 800;

export function ProjectEditForm({
  project,
  templates,
}: {
  project: VideoProject;
  templates: { key: string; name: string }[];
}) {
  const [values, setValues] = useState<FormValues>(() => toFormValues(project));
  const [status, setStatus] = useState<SaveStatus>("idle");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    setStatus("saving");

    debounceRef.current = setTimeout(async () => {
      try {
        const response = await fetch(`/api/projects/${project.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: values.title,
            objective: values.objective || undefined,
            targetAudience: values.targetAudience || undefined,
            tone: values.tone || undefined,
            cta: values.cta || undefined,
            targetDurationSeconds: values.targetDurationSeconds
              ? Number(values.targetDurationSeconds)
              : undefined,
            templateKey: values.templateKey || undefined,
          }),
        });
        setStatus(response.ok ? "saved" : "error");
      } catch {
        setStatus("error");
      }
    }, AUTOSAVE_DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values]);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex justify-end">
        <SaveIndicator status={status} />
      </div>

      <Field label="Título" htmlFor="title">
        <input
          id="title"
          value={values.title}
          maxLength={200}
          onChange={(event) => update("title", event.target.value)}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
      </Field>

      <Field label="Objetivo" htmlFor="objective">
        <input
          id="objective"
          value={values.objective}
          maxLength={500}
          onChange={(event) => update("objective", event.target.value)}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Público-alvo" htmlFor="targetAudience">
          <input
            id="targetAudience"
            value={values.targetAudience}
            maxLength={500}
            onChange={(event) => update("targetAudience", event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </Field>
        <Field label="Tom" htmlFor="tone">
          <input
            id="tone"
            value={values.tone}
            maxLength={200}
            onChange={(event) => update("tone", event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="CTA" htmlFor="cta">
          <input
            id="cta"
            value={values.cta}
            maxLength={200}
            onChange={(event) => update("cta", event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </Field>
        <Field label="Duração alvo (s)" htmlFor="targetDurationSeconds">
          <input
            id="targetDurationSeconds"
            type="number"
            min={1}
            max={180}
            value={values.targetDurationSeconds}
            onChange={(event) => update("targetDurationSeconds", event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </Field>
      </div>

      <Field label="Template" htmlFor="templateKey">
        <select
          id="templateKey"
          value={values.templateKey}
          onChange={(event) => update("templateKey", event.target.value)}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Escolher depois</option>
          {templates.map((template) => (
            <option key={template.key} value={template.key}>
              {template.name}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === "idle") return null;
  const label = { saving: "Salvando…", saved: "Salvo", error: "Erro ao salvar" }[status];
  const color =
    status === "error" ? "text-red-600" : status === "saved" ? "text-emerald-600" : "text-slate-400";
  return <span className={`text-xs font-medium ${color}`}>{label}</span>;
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
    </div>
  );
}
