import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Movio Studio",
  description: "Transforme ideias e mídias em vídeos que prendem atenção.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
