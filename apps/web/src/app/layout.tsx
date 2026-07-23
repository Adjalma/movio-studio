import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ClientOnly } from "@/components/ClientOnly";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Movio Studio",
  description: "Transforme ideias e mídias em vídeos que prendem atenção.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      {/*
        suppressHydrationWarning plus <ClientOnly> below: something on this
        machine mutates the DOM before/during hydration (attributes like
        bis_skin_checked showing up on nested elements across every
        browser). ClientOnly renders nothing until after mount, so the real
        tree is built fresh client-side with nothing to diff against —
        eliminates the mismatch class entirely, not just the warning.
      */}
      <body
        className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased"
        suppressHydrationWarning
      >
        <ClientOnly>{children}</ClientOnly>
      </body>
    </html>
  );
}
