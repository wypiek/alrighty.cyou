import "@fontsource-variable/rubik";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://alrighty.cyou"),
  title: { default: "alrighty: one page for all your links", template: "%s" },
  description: "Make a page at alrighty.cyou with all your links on it. No email needed, and no tracking.",
};
export const viewport: Viewport = { themeColor: "#c4e3d0" };

export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
