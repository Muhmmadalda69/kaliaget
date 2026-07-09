import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getContent } from "@/lib/content";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return {
    title: {
      default: `${content.site.name} — ${content.site.tagline}`,
      template: `%s | ${content.site.name}`,
    },
    description: content.hero.description,
    openGraph: {
      title: content.site.name,
      description: content.hero.description,
      type: "website",
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#15803D",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
