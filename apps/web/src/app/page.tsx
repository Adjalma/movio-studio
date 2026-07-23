import Link from "next/link";
import { Clapperboard } from "lucide-react";
import { Button } from "@movio-studio/ui";

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50 px-6 text-center">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(109,94,247,0.18), transparent 45%), radial-gradient(circle at 80% 80%, rgba(109,94,247,0.14), transparent 45%)",
        }}
      />

      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-accent text-white shadow-soft">
        <Clapperboard size={28} strokeWidth={2.5} />
      </div>

      <h1 className="max-w-xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
        Movio Studio
      </h1>
      <p className="mt-4 max-w-md text-lg text-slate-600">
        Transforme ideias e mídias em vídeos que prendem atenção.
      </p>

      <div className="mt-8 flex gap-3">
        <Link href="/signup">
          <Button size="lg">Criar vídeo</Button>
        </Link>
        <Link href="/login">
          <Button variant="secondary" size="lg">
            Entrar
          </Button>
        </Link>
      </div>
    </main>
  );
}
