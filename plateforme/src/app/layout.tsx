import type { Metadata, Viewport } from "next";
import { GeistSans, GeistMono } from "geist/font"; // <--- Importations corrigées ici
import "./globals.css";

export const metadata: Metadata = {
  title: "Mon Application",
  description: "Description de mon app",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}