import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Latihan Perkalian Cepat",
  description: "Aplikasi latihan perkalian interaktif dan cepat",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#F7F4FD" />
      </head>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
