import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Workshop IA para Produtividade — Do Prompt ao Agente",
  description: "Plataforma interativa, slides sincronizados e Prompt War para a imersão de IA.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
