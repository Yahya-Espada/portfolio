import type { Metadata } from "next";
import type { Content } from "./content";

// Links in a shared preview must be complete, so they appear only once the address is known:
// Vercel gives it by itself. Anywhere else: SITE_URL=https://example.com npm run build
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL ?? (vercel && `https://${vercel}`);

export function meta(t: Content): Metadata {
  const base = { title: t.title, description: t.description };
  if (!site) return base;
  const image = { url: `/share-${t.lang}.jpg`, width: 1200, height: 630, alt: t.title };
  return {
    ...base,
    metadataBase: new URL(site),
    alternates: { canonical: t.home, languages: { en: "/", fr: "/fr/", "x-default": "/" } },
    openGraph: { ...base, type: "website", url: t.home, siteName: "Yahia Wafi", locale: t.lang === "fr" ? "fr_FR" : "en_US", images: [image] },
    twitter: { card: "summary_large_image", ...base, images: [image] },
  };
}
