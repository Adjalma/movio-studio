import Link from "next/link";
import { Button } from "@movio-studio/ui";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-4xl font-bold tracking-tight">Movio Studio</h1>
      <p className="text-lg text-slate-600">
        Transforme ideias e mídias em vídeos que prendem atenção.
      </p>
      <div className="flex gap-3">
        <Link href="/signup">
          <Button>Criar vídeo</Button>
        </Link>
        <Link href="/login">
          <Button variant="secondary">Entrar</Button>
        </Link>
      </div>
    </main>
  );
}
