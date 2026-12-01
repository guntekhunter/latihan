import type { Metadata } from "next";
import "./globals.css";
import Footer from "./components/Footer";
import { GoogleTagManager } from "@next/third-parties/google";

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
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <meta name="theme-color" content="#F7F4FD" />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <div>
          <div>{children}</div>
          <div>
            <Footer />
          </div>
        </div>
      </body>
      <GoogleTagManager gtmId="GTM-W9QKK9TR" />
    </html>
  );
}
