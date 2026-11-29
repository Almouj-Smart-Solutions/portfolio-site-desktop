import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Fira_Sans } from "next/font/google";
import "@/styles/globals.css";
import { getSiteAccents, getSiteMeta, siteDocumentTitle } from "@/lib/content";

const firaSans = Fira_Sans({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-fira",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteMeta();
  const title = siteDocumentTitle(site.name, site.tagline);
  return {
    title: {
      default: title,
      template: `%s | ${site.name}`,
    },
    description: site.tagline
      ? `Portfolio of ${site.name} — ${site.tagline}.`
      : `Portfolio of ${site.name}.`,
    keywords: ["architecture", "research", "urbanism", "Iran", "portfolio"],
    authors: [{ name: site.name }],
    icons: {
      icon: [{ url: "/favicon.png", type: "image/png" }],
      apple: [{ url: "/apple-icon.png", type: "image/png" }],
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const accents = await getSiteAccents();
  const accentStyle = {
    "--color-pink": accents.pink,
    "--color-orange": accents.orange,
    "--color-green": accents.green,
  } as CSSProperties;

  return (
    <html lang="en" className={firaSans.variable} style={accentStyle}>
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
