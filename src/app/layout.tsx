import type { Metadata } from "next";
import { Outfit, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

// Outfit: geometric, more distinctive than the default Inter — pairs well
// with tabular data and holds up at light display weights.
const sans = Outfit({
  variable: "--font-sans",
  subsets: ["latin"],
});

// IBM Plex Mono: the tabular/data face — money, dates, StatCard figures.
// Applied only via the `.tabular` class, never for body/UI text.
const dataFont = IBM_Plex_Mono({
  variable: "--font-data",
  weight: ["500"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Wave CRM",
  description: "CRM de vendas multi-tenant — pipeline, contatos e forecast.",
};

// Applies the persisted (or system) theme before paint to avoid a flash.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${sans.variable} ${dataFont.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
