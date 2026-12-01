import Link from "next/link";
import { Clapperboard, LogOut, Plus } from "lucide-react";
import { Button } from "@movio-studio/ui";
import { listWorkspaceMembers } from "@movio-studio/database";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspace";
import { SidebarNav } from "@/components/SidebarNav";
import { signOutAction } from "../(auth)/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const workspace = await getCurrentWorkspace(supabase);
  const { data: { user } } = await supabase.auth.getUser();
  const membership = user ? (await listWorkspaceMembers(supabase, workspace.id)).find((m) => m.user_id === user.id) : undefined;
  const canAdmin = Boolean(membership && ["owner", "admin"].includes(membership.role));

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-64 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center gap-2 px-5 py-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-accent text-white">
            <Clapperboard size={18} strokeWidth={2.5} />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900">Movio Studio</span>
        </div>

        <div className="px-3">
          <Link href="/projects/new">
            <Button className="w-full justify-center">
              <Plus size={16} />
              Criar vídeo
            </Button>
          </Link>
        </div>

        <div className="mt-6">
          <SidebarNav canAdmin={canAdmin} />
        </div>

        <div className="mt-auto border-t border-slate-100 p-3">
          <div className="flex items-center justify-between gap-2 rounded-lg px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">{workspace.name}</p>
              <p className="text-xs text-slate-400">Plano {workspace.plan}</p>
            </div>
            <form action={signOutAction}>
              <button
                type="submit"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                aria-label="Sair"
                title="Sair"
              >
                <LogOut size={16} />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <main className="pl-64">
        <div className="mx-auto max-w-5xl px-8 py-10">{children}</div>
      </main>
    </div>
  );
}
