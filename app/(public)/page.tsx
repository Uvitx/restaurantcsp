import { publicOrigin } from "@/lib/domains";
import { content } from "@/lib/backend";
import { Hero, Values, MenuSection, Feature, Cards } from "@/components/Public";
import { pageMeta } from "@/lib/seo";
export const generateMetadata = () => pageMeta("inicio");
export default async function Home() {
  const [doc, empresa] = await Promise.all([
    content("inicio"),
    content("empresas"),
  ]);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Restaurant",
            name: "Casino Sra. Pilar",
            url: publicOrigin,
            servesCuisine: "Chilena",
            address: {
              "@type": "PostalAddress",
              addressLocality: "Cerrillos",
              addressRegion: "Región Metropolitana",
              addressCountry: "CL",
            },
          }),
        }}
      />
      <Hero doc={doc} />
      <Values />
      {doc.blocks.length > 1 && (
        <section className="wrap pageContent">
          <Cards blocks={doc.blocks.slice(1)} />
        </section>
      )}
      <MenuSection />
      <Feature doc={empresa} />
    </>
  );
}
