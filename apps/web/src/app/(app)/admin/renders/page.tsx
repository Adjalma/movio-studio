import Link from "next/link";
import { redirect } from "next/navigation";
import { listWorkspaceMembers, listWorkspaceRenderJobs } from "@movio-studio/database";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspace";

export const dynamic = "force-dynamic";

const active = new Set(["pending", "queued", "processing", "uploading", "retrying"]);

export default async function RenderAdminPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const workspace = await getCurrentWorkspace(supabase);
  const member = (await listWorkspaceMembers(supabase, workspace.id)).find((m) => m.user_id === user.id);
  if (!member || !["owner", "admin"].includes(member.role)) redirect("/dashboard");
  const jobs = await listWorkspaceRenderJobs(supabase, workspace.id);
  const totals = [
    { label: "Em andamento", count: jobs.filter((job) => active.has(job.status)).length },
    { label: "Concluídos", count: jobs.filter((job) => job.status === "completed").length },
    { label: "Falhos", count: jobs.filter((job) => job.status === "failed").length },
    { label: "Cancelados", count: jobs.filter((job) => job.status === "cancelled").length },
  ];
  return (
    <section className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase text-slate-400">Operações · {workspace.name}</p>
        <h1 className="text-2xl font-bold text-slate-900">Fila de renderização</h1>
        <p className="text-sm text-slate-500">Últimos 100 jobs deste workspace. Atualize a página para consultar o estado atual.</p>
      </header>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {totals.map(({ label, count }) => (
          <div key={label} className="card p-4"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-slate-900">{count}</p></div>
        ))}
      </div>
      <div className="card overflow-x-auto">
        {jobs.length === 0 ? <p className="p-6 text-sm text-slate-500">Nenhum job de renderização neste workspace.</p> : (
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs text-slate-500"><tr>
              {["Job", "Estado", "Progresso", "Tentativas", "Atualização", "Erro"].map((label) => <th key={label} className="px-4 py-3">{label}</th>)}
            </tr></thead>
            <tbody>{jobs.map((job) => (
              <tr key={job.id} className="border-b border-slate-100">
                <td className="px-4 py-3"><Link className="font-medium text-brand-accent" href={`/projects/${job.project_id}/render`}>{job.id.slice(0, 8)}</Link></td>
                <td className="px-4 py-3">{job.status}</td>
                <td className="px-4 py-3"><progress className="w-20" max={100} value={job.progress} /> {job.progress}%</td>
                <td className="px-4 py-3">{job.attempt}/{job.max_attempts}</td>
                <td className="whitespace-nowrap px-4 py-3">{new Date(job.updated_at).toLocaleString("pt-BR")}</td>
                <td className="px-4 py-3">{job.error_code ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </section>
  );
}
