import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AISettingsProvider } from "@/lib/ai-settings";
import { themeInitScript } from "@/components/kit/theme-toggle";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const SITE = "https://insightboard-ai.pages.dev";
const TITLE = "InsightBoard AI: AI data analyst that answers questions in plain English";
const DESC = "Skip the wait for a report. An AI data analyst turns plain-English questions into guarded SQL, charts and tables, running in your browser so your data stays private. Built demo by Akshay Kumar, AI engineer.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESC,
  alternates: { canonical: "/" },
  authors: [{ name: "Akshay Kumar" }],
  openGraph: { type: "website", url: SITE, siteName: "InsightBoard AI", title: TITLE, description: DESC, images: [{ url: "/og.png", width: 1200, height: 630, alt: "InsightBoard AI: ask your data in plain English" }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0b1220" }] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInitScript }} /></head>
      <body className="flex min-h-full flex-col"><script dangerouslySetInnerHTML={{ __html: "window.__ibEarly=0;[\"pointerdown\",\"keydown\",\"touchstart\"].forEach(function(e){addEventListener(e,function(){window.__ibEarly=1},{once:true,passive:true,capture:true})})" }} /><AISettingsProvider>{children}</AISettingsProvider></body>
    </html>
  );
}
