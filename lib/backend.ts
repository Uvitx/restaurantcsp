import "server-only";
import { acceptsAdmin } from "./domains";
import { cookies, headers } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { demoDb } from "./demo";
import { type Content, seed } from "./content";
export const local = !process.env.SUPABASE_URL;
export function api() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
}
export function privileged() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false } },
  );
}
export async function authClient() {
  if (!acceptsAdmin((await headers()).get("host")))
    throw Error("Acceso restringido");
  const jar = await cookies();
  return createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (values) => {
          try {
            for (const { name, value, options } of values)
              jar.set(name, value, {
                ...options,
                httpOnly: true,
                secure: !!process.env.VERCEL,
                sameSite: "lax",
              });
          } catch {
            /* Server components have a read-only cookie jar. */
          }
        },
      },
    },
  );
}
export async function identity(): Promise<{
  email: string;
  role: string;
} | null> {
  if (!acceptsAdmin((await headers()).get("host"))) return null;
  if (local) {
    const token = (await cookies()).get("csp_session")?.value;
    if (!token) return null;
    const row = demoDb()
      .prepare(
        "SELECT m.email,m.role FROM members m JOIN sessions s ON m.email=s.email WHERE s.token=? AND s.expires>?",
      )
      .get(hash(token), Date.now());
    return row ? { email: String(row.email), role: String(row.role) } : null;
  }
  const client = await authClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return null;
  const { data } = await client
    .from("members")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  return data ? { email: user.email || "", role: data.role } : null;
}
export function hash(input: string) {
  return createHash("sha256").update(input).digest("hex");
}
export async function requireRole(admin = false) {
  const member = await identity();
  if (!member || (admin && member.role !== "admin"))
    throw Error("Acceso restringido");
  return member;
}
export async function content(key: string, draft = false): Promise<Content> {
  if (draft) await requireRole();
  if (local) {
    const row = demoDb()
      .prepare("SELECT draft,live FROM docs WHERE key=?")
      .get(key);
    if (!row) throw Error("Contenido inexistente");
    return JSON.parse(String(row[draft ? "draft" : "live"]));
  }
  const client = draft ? await authClient() : api();
  const { data, error } = await client
    .from(draft ? "drafts" : "published")
    .select("body")
    .eq("key", key)
    .maybeSingle();
  if (error) throw error;
  if (!data)
    throw Error(
      "Carga los contenidos iniciales en Supabase antes de abrir el sitio.",
    );
  return data.body;
}
export async function saveContent(
  key: string,
  body: Content,
  publish: boolean,
) {
  await requireRole(publish);
  if (!Object.hasOwn(seed, key) && !customKey(key))
    throw Error("Clave inválida");
  if (local) {
    const json = JSON.stringify(body);
    demoDb()
      .prepare(
        publish
          ? "UPDATE docs SET draft=?,live=? WHERE key=?"
          : "UPDATE docs SET draft=? WHERE key=?",
      )
      .run(...(publish ? [json, json, key] : [json, key]));
    return;
  }
  const client = await authClient();
  const { error } = await client.rpc("save_document", {
    doc_key: key,
    new_body: body,
    publish_now: publish,
  });
  if (error) throw error;
}
export async function quotes() {
  await requireRole(true);
  if (local)
    return demoDb()
      .prepare(
        "SELECT id,data,status,created FROM quotes ORDER BY created DESC",
      )
      .all()
      .map((row) => ({
        ...JSON.parse(String(row.data)),
        id: row.id,
        status: row.status,
        created: row.created,
      })) as Quote[];
  const client = await authClient();
  const rows = await allPages((from, to) =>
    client
      .from("quotes")
      .select("id,data,status,created")
      .order("created", { ascending: false })
      .order("id")
      .range(from, to),
  );
  return rows.map((row) => ({
    ...row.data,
    id: row.id,
    status: row.status,
    created: row.created,
  })) as Quote[];
}
export type Quote = {
  id: string;
  company: string;
  name: string;
  email: string;
  people: number;
  message: string;
  status: string;
  created: string;
};

export function customKey(key: string) {
  return /^pagina-[a-z][a-z0-9-]{0,62}$/.test(key);
}
export async function customPages(
  draft = false,
): Promise<{ key: string; title: string }[]> {
  if (draft) await requireRole();
  if (local) {
    const field = draft ? "draft" : "live";
    return demoDb()
      .prepare(
        "SELECT key,json_extract(" +
          field +
          ",'$.title') as title FROM docs WHERE key LIKE 'pagina-%' AND " +
          field +
          " IS NOT NULL ORDER BY key",
      )
      .all()
      .map((row) => ({ key: String(row.key), title: String(row.title) }));
  }
  const client = draft ? await authClient() : api();
  return allPages((from, to) =>
    client
      .from(draft ? "drafts" : "published")
      .select("key,title:body->>title")
      .like("key", "pagina-%")
      .order("key")
      .range(from, to),
  );
}

// The Data API limits row counts per request. Use a stable order for every page.
async function allPages<T>(
  load: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
) {
  const size = 100;
  const rows: T[] = [];
  for (let offset = 0; ; offset += size) {
    const { data, error } = await load(offset, offset + size - 1);
    if (error) throw error;
    if (!data) throw Error("Respuesta incompleta de Supabase.");
    rows.push(...data);
    if (data.length < size) return rows;
  }
}
export async function members() {
  await requireRole(true);
  if (local)
    return demoDb()
      .prepare("SELECT email,role FROM members ORDER BY email")
      .all();
  const client = await authClient();
  return allPages((from, to) =>
    client.from("members").select("email,role").order("id").range(from, to),
  );
}
