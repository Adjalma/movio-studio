"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ProjectRowActions({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);

  async function handleDuplicate() {
    setIsBusy(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/duplicate`, { method: "POST" });
      if (!response.ok) throw new Error("duplicate failed");
      router.refresh();
    } catch {
      window.alert("Não foi possível duplicar o projeto. Tente novamente.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Excluir este projeto? Essa ação não pode ser desfeita.")) return;

    setIsBusy(true);
    try {
      const response = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("delete failed");
      router.refresh();
    } catch {
      window.alert("Não foi possível excluir o projeto. Tente novamente.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="flex gap-2 text-sm">
      <button
        type="button"
        onClick={handleDuplicate}
        disabled={isBusy}
        className="text-slate-600 hover:text-slate-900 disabled:opacity-50"
      >
        Duplicar
      </button>
      <button
        type="button"
        onClick={handleDelete}
        disabled={isBusy}
        className="text-red-600 hover:text-red-800 disabled:opacity-50"
      >
        Excluir
      </button>
    </div>
  );
}
