import { content, local } from "./backend";
import { routes } from "./content";
import type { Metadata } from "next";
export async function pageMeta(key: string): Promise<Metadata> {
  const d = await content(key);
  const title =
    d.seoTitle ||
    (key === "inicio" ? "Cocina casera en Cerrillos" : d.title) +
      " | Casino Sra. Pilar";
  const description = d.seoDescription || d.description;
  return {
    title,
    description,
    alternates: { canonical: routes[key] || "/" + key.slice(7) },
    robots: local ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "website",
      locale: "es_CL",
      title,
      description,
      url: routes[key] || "/" + key.slice(7),
      images: [d.blocks[0]?.image || "/images/hero.webp"],
    },
  };
}
