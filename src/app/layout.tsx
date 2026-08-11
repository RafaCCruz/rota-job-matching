import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Rota — Encontre sua próxima vaga", description: "Plataforma inteligente de busca e matching de vagas" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-white antialiased">{children}</body>
    </html>
  );
}
