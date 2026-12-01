"use server";
import { acceptsAdmin } from "@/lib/domains";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  authClient,
  local,
  requireRole,
  hash,
  privileged,
  saveContent,
  customKey,
} from "@/lib/backend";
import { demoDb, localSecret } from "@/lib/demo";
import { contentSchema, keys, socialUrl, routes } from "@/lib/content";
const val = (f: FormData, k: string) => String(f.get(k) || "").trim();
export async function login(form: FormData) {
  if (!acceptsAdmin((await headers()).get("host")))
    throw Error("Acceso restringido");
  const email = val(form, "email").toLowerCase(),
    pass = val(form, "password");
  let ok = false;
  if (local) {
    const a = Buffer.from(hash(pass)),
      b = Buffer.from(hash(localSecret()));
    if (
      timingSafeEqual(a, b) &&
      demoDb().prepare("SELECT 1 FROM members WHERE email=?").get(email)
    ) {
      const token = randomBytes(32).toString("base64url");
      demoDb()
        .prepare("INSERT INTO sessions VALUES(?,?,?)")
        .run(hash(token), email, Date.now() + 8 * 3600000);
      (await cookies()).set("csp_session", token, {
        httpOnly: true,
        sameSite: "strict",
        maxAge: 28800,
        path: "/",
      });
      ok = true;
    }
  } else {
    const client = await authClient();
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password: pass,
    });
    if (!error && data.user) {
      const { data: member } = await client
        .from("members")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();
      ok = member?.role === "admin" || member?.role === "editor";
      if (!ok) await client.auth.signOut({ scope: "local" });
    }
  }
  redirect(ok ? "/admin" : "/admin?error=acceso");
}
export async function logout() {
  if (!acceptsAdmin((await headers()).get("host")))
    throw Error("Acceso restringido");
  if (local) {
    const jar = await cookies();
    demoDb()
      .prepare("DELETE FROM sessions WHERE token=?")
      .run(hash(jar.get("csp_session")?.value || ""));
    jar.delete("csp_session");
  } else await (await authClient()).auth.signOut();
  redirect("/admin");
}
const lead = z.object({
  company: z.string().min(2).max(150),
  name: z.string().min(2).max(120),
  email: z.email().max(254),
  people: z.coerce.number().int().min(1).max(100000),
  message: z.string().max(2000),
});
export async function submitQuote(_prev: string, form: FormData) {
  const parsed = lead.safeParse(Object.fromEntries(form));
  if (!parsed.success || val(form, "website"))
    return "Revisa los datos de contacto y el número de comensales.";
  const h = await headers();
  const ip = h.get("x-vercel-forwarded-for")?.split(",")[0] || "local";
  const fingerprint = hash(
    (process.env.LEAD_HASH_SECRET || (local ? localSecret() : "")) + ip,
  );
  const id = randomUUID();
  if (local) {
    const db = demoDb();
    const result = db
      .prepare(
        "INSERT INTO quotes SELECT ?,?,'Nueva',?,? WHERE (SELECT count(*) FROM quotes WHERE fingerprint=? AND created>?)<4",
      )
      .run(
        id,
        JSON.stringify(parsed.data),
        new Date().toISOString(),
        fingerprint,
        fingerprint,
        new Date(Date.now() - 3600000).toISOString(),
      );
    if (!result.changes)
      return "Alcanzaste el límite de solicitudes. Intenta en una hora.";
  } else {
    const { data, error } = await privileged().rpc("accept_quote", {
      payload: parsed.data,
      source_hash: fingerprint,
    });
    if (error) return "No pudimos registrar tu solicitud. Intenta nuevamente.";
    if (!data)
      return "Alcanzaste el límite de solicitudes. Intenta en una hora.";
  }
  return "ok";
}
export async function editDocument(_prev: string, form: FormData) {
  const key = val(form, "key");
  const publish = form.get("intent") === "publish";
  await requireRole(publish);
  try {
    if (!keys.includes(key) && !customKey(key)) return "Contenido desconocido.";
    const parsed = contentSchema.parse(JSON.parse(val(form, "body")));
    if (
      key === "redes" &&
      parsed.blocks.some((b) => b.text && !socialUrl(b.label, b.text))
    )
      return "Usa un enlace HTTPS del servicio correspondiente.";
    await saveContent(key, parsed, publish);
    revalidatePath("/", "layout");
    return publish ? "Cambios publicados." : "Borrador guardado.";
  } catch {
    return "No se pudo guardar. Revisa los campos y sus límites.";
  }
}
export async function changeStatus(form: FormData) {
  await requireRole(true);
  const status = z
      .enum(["Nueva", "En seguimiento", "Cerrada"])
      .parse(val(form, "status")),
    id = z.uuid().parse(val(form, "id"));
  if (local)
    demoDb().prepare("UPDATE quotes SET status=? WHERE id=?").run(status, id);
  else {
    const { error } = await (
      await authClient()
    )
      .from("quotes")
      .update({ status })
      .eq("id", id);
    if (error) throw error;
  }
  revalidatePath("/admin");
}
export async function setMember(_prev: string, form: FormData) {
  const actor = await requireRole(true);
  const email = val(form, "email").toLowerCase(),
    role = val(form, "role");
  if (
    !z.email().safeParse(email).success ||
    !["admin", "editor", "revocar"].includes(role) ||
    email === actor.email
  )
    return "Revisa el correo. Tu propio acceso está protegido.";
  if (local) {
    if (role === "revocar") {
      demoDb().prepare("DELETE FROM sessions WHERE email=?").run(email);
      demoDb().prepare("DELETE FROM members WHERE email=?").run(email);
    } else
      demoDb()
        .prepare(
          "INSERT INTO members VALUES(?,?) ON CONFLICT(email) DO UPDATE SET role=excluded.role",
        )
        .run(email, role);
  } else {
    const client = await authClient();
    const { error } = await client.rpc("set_member", {
      target_email: email,
      new_role: role,
    });
    if (error)
      return "Debe existir una cuenta de Supabase Auth con ese correo.";
  }
  revalidatePath("/admin");
  return "Permisos actualizados.";
}
export async function uploadMedia(_prev: string, form: FormData) {
  await requireRole();
  const file = form.get("image");
  if (!(file instanceof File) || !file.size || file.size > 3 * 1024 * 1024)
    return "Selecciona un JPG, PNG o WebP de hasta 3 MB.";
  const bytes = Buffer.from(await file.arrayBuffer());
  let ext = "";
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))
    ext = "png";
  else if (bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex")))
    ext = "jpg";
  else if (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  )
    ext = "webp";
  if (!ext) return "Formato de imagen inválido.";
  const name = randomUUID() + "." + ext;
  if (local) demoDb().prepare("INSERT INTO media VALUES(?,?)").run(name, bytes);
  else {
    const { error } = await (
      await authClient()
    ).storage
      .from("cms-media")
      .upload(name, bytes, {
        contentType: "image/" + (ext === "jpg" ? "jpeg" : ext),
      });
    if (error) return "No pudimos guardar la imagen.";
  }
  revalidatePath("/admin");
  return "Imagen guardada.";
}

export async function createPage(_prev: string, form: FormData) {
  await requireRole();
  const slug = val(form, "slug"),
    title = val(form, "title"),
    key = "pagina-" + slug;
  if (
    !customKey(key) ||
    Object.hasOwn(routes, slug) ||
    ["admin", "media", "inicio"].includes(slug) ||
    !title ||
    title.length > 130
  )
    return "Revisa el título y la dirección de la página.";
  const body = {
    title,
    description: "",
    seoTitle: "",
    seoDescription: "",
    blocks: [],
  };
  if (local) {
    if (
      !demoDb()
        .prepare("INSERT OR IGNORE INTO docs(key,draft) VALUES(?,?)")
        .run(key, JSON.stringify(body)).changes
    )
      return "Esta dirección ya existe.";
  } else {
    const { error } = await (
      await authClient()
    )
      .from("drafts")
      .insert({ key, body });
    if (error)
      return "No pudimos crear esta página. Comprueba si la dirección ya existe.";
  }
  revalidatePath("/admin");
  redirect("/admin?tab=paginas&doc=" + key);
}
