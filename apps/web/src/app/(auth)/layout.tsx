import { Clapperboard } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-6">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(circle at 15% 10%, rgba(109,94,247,0.16), transparent 45%), radial-gradient(circle at 85% 90%, rgba(109,94,247,0.12), transparent 45%)",
        }}
      />

      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-accent text-white shadow-soft">
            <Clapperboard size={20} strokeWidth={2.5} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Movio Studio</h1>
          <p className="mt-1 text-sm text-slate-500">
            Transforme ideias e mídias em vídeos que prendem atenção.
          </p>
        </div>
        <div className="card p-7">{children}</div>
      </div>
    </main>
  );
}
