import { cn } from "@movio-studio/ui";

const STATUS_LABEL: Record<string, string> = {
  draft: "Rascunho",
  ready: "Pronto",
  queued: "Na fila",
  preparing: "Preparando",
  rendering: "Renderizando",
  uploading: "Enviando",
  completed: "Concluído",
  failed: "Falhou",
  cancelled: "Cancelado",
  archived: "Arquivado",
};

const STATUS_STYLE: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  ready: "bg-blue-100 text-blue-700",
  queued: "bg-amber-100 text-amber-700",
  preparing: "bg-amber-100 text-amber-700",
  rendering: "bg-amber-100 text-amber-700",
  uploading: "bg-amber-100 text-amber-700",
  completed: "bg-emerald-100 text-emerald-700",
  failed: "bg-red-100 text-red-700",
  cancelled: "bg-slate-100 text-slate-500",
  archived: "bg-slate-100 text-slate-500",
};

export function ProjectStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-0.5 text-xs font-medium",
        STATUS_STYLE[status] ?? "bg-slate-100 text-slate-700",
      )}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}
