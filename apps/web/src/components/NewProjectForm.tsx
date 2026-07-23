"use client";

import { useActionState } from "react";
import { createProjectAction, type CreateProjectFormState } from "@/app/(app)/projects/new/actions";
import { SubmitButton } from "@/components/SubmitButton";

const initialState: CreateProjectFormState = {};

export function NewProjectForm({ templates }: { templates: { key: string; name: string }[] }) {
  const [state, formAction] = useActionState(createProjectAction, initialState);

  return (
    <form action={formAction} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
      <Field label="Título" htmlFor="title" required>
        <input
          id="title"
          name="title"
          required
          maxLength={200}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          placeholder="Ex: 3 dicas para vender mais no Instagram"
        />
      </Field>

      <Field label="Objetivo" htmlFor="objective">
        <input
          id="objective"
          name="objective"
          maxLength={500}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          placeholder="Ex: gerar reconhecimento de marca"
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Público-alvo" htmlFor="targetAudience">
          <input
            id="targetAudience"
            name="targetAudience"
            maxLength={500}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </Field>
        <Field label="Tom" htmlFor="tone">
          <input
            id="tone"
            name="tone"
            maxLength={200}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            placeholder="Ex: descontraído, direto, inspirador"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="CTA" htmlFor="cta">
          <input
            id="cta"
            name="cta"
            maxLength={200}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            placeholder="Ex: siga para mais dicas"
          />
        </Field>
        <Field label="Duração alvo (s)" htmlFor="targetDurationSeconds">
          <input
            id="targetDurationSeconds"
            name="targetDurationSeconds"
            type="number"
            min={1}
            max={180}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            placeholder="30"
          />
        </Field>
      </div>

      <Field label="Template" htmlFor="templateKey">
        <select
          id="templateKey"
          name="templateKey"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          defaultValue=""
        >
          <option value="">Escolher depois</option>
          {templates.map((template) => (
            <option key={template.key} value={template.key}>
              {template.name}
            </option>
          ))}
        </select>
      </Field>

      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}

      <SubmitButton>Criar projeto</SubmitButton>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700">
        {label} {required ? <span className="text-red-500">*</span> : null}
      </label>
      {children}
    </div>
  );
}
