import { notFound } from "next/navigation";
import Link from "next/link";
import { content, local, customKey, customPages } from "@/lib/backend";
import { routes, socialUrl } from "@/lib/content";
import { Cards, MenuSection } from "@/components/Public";
import { QuoteForm } from "@/components/Forms";
import { pageMeta } from "@/lib/seo";
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ dia?: string }>;
};
async function resolveKey(slug: string) {
  if (Object.hasOwn(routes, slug) && slug !== "inicio") return slug;
  const key = "pagina-" + slug;
  if (customKey(key) && (await customPages()).some((p) => p.key === key))
    return key;
  notFound();
}
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return pageMeta(await resolveKey(slug));
}
export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const key = await resolveKey(slug);
  if (slug === "menu")
    return <MenuSection weekly selected={(await searchParams).dia} />;
  const doc = await content(key);
  const social = slug === "contacto" ? await content("redes") : null;
  return (
    <>
      <section className="intro">
        <div className="wrap">
          <div className="eyebrow">
            <span />
            Casino Sra. Pilar
          </div>
          <h1>{doc.title}</h1>
          <p>{doc.description}</p>
        </div>
      </section>
      <section className="wrap pageContent">
        {doc.blocks.length > 0 && <Cards blocks={doc.blocks} />}
        {slug === "cotizar" ? <QuoteForm demo={local} /> : null}
        {["contacto", "empresas", "promociones"].includes(slug) && (
          <div className="actions">
            <Link className="button" href="/cotizar">
              Solicitar cotización
            </Link>
            {social?.blocks.map((b) => {
              const url = socialUrl(b.label, b.text);
              return (
                url && (
                  <a className="outline" href={url} key={b.label}>
                    {b.label}
                  </a>
                )
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
