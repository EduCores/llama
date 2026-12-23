import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { StoreShell } from "@/components/modules/StoreShell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://llamaimport.cl").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Llama Import | Importadora Mayorista Herramientas, LED e Instrumentos",
    template: "%s | Llama Import",
  },
  description:
    "Llama Import (Llama Chile) - Importadora y distribuidor mayorista de herramientas, iluminación LED, instrumentos de medición y artículos eléctricos. Envíos a todo Chile. Venta mayorista B2B.",
  keywords: [
    "herramientas",
    "led",
    "iluminacion",
    "multimetro",
    "llama import",
    "llama chile",
    "importadora",
    "chile",
    "ferreteria",
    "b2b",
    "mayorista",
  ],
  alternates: { canonical: "/" },
  icons: { icon: "/logo1.png", apple: "/logo1.png" },
  openGraph: {
    type: "website",
    locale: "es_CL",
    url: SITE_URL,
    siteName: "Llama Import",
    title: "Llama Import | Importadora Mayorista",
    description: "Herramientas, LED e instrumentos con despacho a todo Chile. Llama Chile.",
    images: [{ url: "/og-llama-import.png", width: 1024, height: 1024, alt: "Llama Import" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Llama Import | Importadora Mayorista",
    description: "Importadora mayorista — Herramientas, LED e instrumentos en Chile.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL" data-layout="marketplace" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans bg-[#F4F7FB] text-slate-900 dark:bg-[#081221] dark:text-slate-100 transition-colors`}>
        <Providers>
          <StoreShell>{children}</StoreShell>
        </Providers>
      </body>
    </html>
  );
}
