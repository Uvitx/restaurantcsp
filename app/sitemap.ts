import { publicOrigin } from "@/lib/domains";
import { routes } from "@/lib/content";
import { customPages } from "@/lib/backend";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const extra = await customPages();
  return [
    ...Object.values(routes),
    ...extra.map((p) => "/" + p.key.slice(7)),
  ].map((path) => ({ url: publicOrigin + path }));
}
