import type { Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { en as t } from "@/lib/content";
import { fonts } from "@/lib/fonts";
import { meta } from "@/lib/meta";
import "../globals.css";

export const metadata = meta(t);
export const viewport: Viewport = { themeColor: "#eef0f4" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang={t.lang} className={fonts}><body>{children}{process.env.VERCEL && <Analytics />}</body></html>;
}
