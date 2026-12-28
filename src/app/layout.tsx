import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.ALRIGHTY_URL ?? "https://alrighty.cyou"),
  title: "alrighty.cyou, a page that looks like you",
  description: "One page for your links, music and everything else. Change every colour, font, effect and layout. All of it is free.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1d4ed8" };

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" data-glass-theme="dark" suppressHydrationWarning>
      <body>
        <link rel="stylesheet" href="/fonts/fonts.css" precedence="default" />
        {children}
      </body>
    </html>
  );
}
