import { api, authClient, local, identity } from "@/lib/backend";
import { demoDb } from "@/lib/demo";
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (!/^[a-f0-9-]{36}\.(png|webp|jpg)$/.test(name))
    return new Response(null, { status: 404 });
  const headers = {
    "Content-Type":
      "image/" + (name.endsWith(".jpg") ? "jpeg" : name.split(".").pop()),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (local) {
    const published = demoDb()
      .prepare(
        "SELECT 1 FROM docs,json_each(docs.live,'$.blocks') b WHERE json_extract(b.value,'$.image')=? LIMIT 1",
      )
      .get("/media/" + name);
    if (!published && !(await identity()))
      return new Response(null, { status: 404 });
    const row = demoDb()
      .prepare("SELECT bytes FROM media WHERE name=?")
      .get(name);
    return row
      ? new Response(new Uint8Array(row.bytes as Uint8Array), { headers })
      : new Response(null, { status: 404 });
  }
  const client = (await identity()) ? await authClient() : api();
  const { data, error } = await client.storage.from("cms-media").download(name);
  if (error) return new Response(null, { status: 404 });
  return new Response(data, { headers });
}
