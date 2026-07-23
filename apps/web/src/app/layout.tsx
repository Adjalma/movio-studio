import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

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
        suppressHydrationWarning on html/body is the Next.js-documented fix
        for antivirus/security browser extensions (Kaspersky, Avast, etc.)
        that inject bis_skin_checked/bis_register attributes into the DOM
        before React hydrates — it's not something app code can control.
        https://nextjs.org/docs/messages/react-hydration-error
      */}
      <body
        className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
