import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Luperfumes | Perfumaria de Ambiente",
  description: "E-commerce de perfumaria com catalogo, checkout, frete e admin.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
