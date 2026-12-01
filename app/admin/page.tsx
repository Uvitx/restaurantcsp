import {
  identity,
  content,
  local,
  members,
  quotes,
  customPages,
} from "@/lib/backend";
import { localSecret } from "@/lib/demo";
import { dayKeys, days, routes, keys } from "@/lib/content";
import { mediaLibrary } from "@/lib/media";
import { login, logout, changeStatus } from "@/app/actions";
import { MemberForm, Upload, NewPage } from "@/components/Forms";
import { Editor } from "@/components/Editor";
import Link from "next/link";
import Image from "next/image";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Administración | Casino Sra. Pilar",
  robots: { index: false, follow: false },
};
const sections: Record<string, string> = {
  resumen: "Dashboard",
  paginas: "Páginas y SEO",
  menu: "Menú semanal",
  promociones: "Promociones",
  media: "Multimedia",
  redes: "Redes sociales",
  leads: "Cotizaciones",
  stats: "Estadísticas",
  usuarios: "Usuarios y permisos",
};
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; doc?: string; error?: string }>;
}) {
  const query = await searchParams;
  const user = await identity();
  if (!user) {
    if (local) localSecret();
    return (
      <main id="contenido" className="cms">
        <div className="wrap">
          <div className="login">
            <Image
              src="/images/logo.png"
              width={76}
              height={67}
              alt="Casino Sra. Pilar"
            />
            <h1>Administración</h1>
            <p>Accede al panel de contenidos.</p>
            <form className="form" action={login}>
              <label>
                Correo electrónico
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                />
              </label>
              <label>
                Contraseña
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <button className="button">Ingresar</button>
              {query.error && (
                <p role="alert">Revisa tus credenciales y permisos.</p>
              )}
              {local && (
                <small>
                  Demo local · admin@demo.local
                  <br />
                  La contraseña está en .demo/clave-local.
                </small>
              )}
            </form>
          </div>
        </div>
      </main>
    );
  }
  const admin = user.role === "admin";
  const allowed = Object.keys(sections).filter(
    (x) => admin || !["usuarios", "leads", "stats"].includes(x),
  );
  const tab = allowed.includes(query.tab || "") ? query.tab! : "resumen";
  const extra = ["paginas", "resumen"].includes(tab)
    ? await customPages(true)
    : [];
  const docKeys =
    tab === "paginas"
      ? [...Object.keys(routes), "destacados", ...extra.map((p) => p.key)]
      : tab === "menu"
        ? [...dayKeys.map((k) => "menu-" + k), "menu-habituales"]
        : ["redes", "promociones"].includes(tab)
          ? [tab]
          : [];
  const docKey = docKeys.includes(query.doc || "") ? query.doc! : docKeys[0];
  const media = docKey || tab === "media" ? await mediaLibrary() : [];
  const leads =
    admin && ["resumen", "leads", "stats"].includes(tab) ? await quotes() : [];
  const users = tab === "usuarios" ? await members() : [];
  return (
    <main className="cms" id="contenido">
      <div className="wrap">
        <div className="cmsHead">
          <div>
            <div className="eyebrow">
              <span />
              Casino Sra. Pilar {local ? "· Demo local" : ""}
            </div>
            <h1>Administración</h1>
          </div>
          <form action={logout}>
            <small>
              {user.email} · {admin ? "Administrador" : "Editor"}{" "}
            </small>
            <button className="outline">Cerrar sesión</button>
          </form>
        </div>
        <div className="cmsShell">
          <nav className="cmsNav" aria-label="Administración">
            {allowed.map((k) => (
              <Link
                aria-current={tab === k ? "page" : undefined}
                key={k}
                href={"/admin?tab=" + k}
              >
                {sections[k]}
              </Link>
            ))}
          </nav>
          <section className="panel">
            <h2>{sections[tab]}</h2>
            {tab === "resumen" && (
              <>
                <p>
                  {keys.length + extra.length} documentos de contenido ·{" "}
                  {admin
                    ? leads.length + " solicitudes recibidas"
                    : "Acceso de edición"}
                </p>
                <div className="actions">
                  <Link className="button" href="/admin?tab=menu">
                    Editar menú
                  </Link>
                  <Link className="outline" href="/admin?tab=paginas">
                    Administrar páginas
                  </Link>
                </div>
              </>
            )}
            {tab === "paginas" && <NewPage />}
            {docKey && (
              <>
                <div className="tabs">
                  {docKeys.map((key, i) => (
                    <Link
                      key={key}
                      aria-current={key === docKey ? "page" : undefined}
                      href={"/admin?tab=" + tab + "&doc=" + key}
                    >
                      {tab === "menu"
                        ? days[i] || "Nuestros clásicos"
                        : extra.find((p) => p.key === key)?.title ||
                          key.charAt(0).toUpperCase() + key.slice(1)}
                    </Link>
                  ))}
                </div>
                {tab === "menu" && (
                  <p>
                    {docKey === "menu-habituales"
                      ? "Los platos que publiques aquí aparecerán todos los días de la semana."
                      : "Añade las alternativas de este día. Los clásicos se gestionan en su propia pestaña."}
                  </p>
                )}
                <Editor
                  key={docKey}
                  initial={await content(docKey, true)}
                  docKey={docKey}
                  admin={admin}
                  media={media}
                />
              </>
            )}
            {tab === "media" && (
              <>
                <Upload />
                <div className="cards">
                  {media.map((src) => (
                    <div key={src}>
                      <Image
                        src={src}
                        alt={src.split("/").pop() || ""}
                        width={220}
                        height={140}
                        unoptimized
                      />
                      <small className="break-all">
                        {src.split("/").pop()}
                      </small>
                    </div>
                  ))}
                </div>
              </>
            )}
            {tab === "leads" &&
              (leads.length ? (
                leads.map((l) => (
                  <article key={l.id} className="record">
                    <h3>{l.company}</h3>
                    <p>
                      {l.name} · {l.email} · {l.people} comensales
                    </p>
                    <p>{l.message}</p>
                    <small>
                      {new Date(l.created).toLocaleDateString("es-CL", {
                        timeZone: "America/Santiago",
                      })}
                    </small>
                    <form action={changeStatus} className="actions">
                      <input type="hidden" name="id" value={l.id} />
                      <label>
                        Estado
                        <select name="status" defaultValue={l.status}>
                          {["Nueva", "En seguimiento", "Cerrada"].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                      <button className="outline">Guardar estado</button>
                    </form>
                  </article>
                ))
              ) : (
                <p>Aún no hay solicitudes.</p>
              ))}
            {tab === "stats" && (
              <>
                <p>Solicitudes recibidas: {leads.length}</p>
                {["Nueva", "En seguimiento", "Cerrada"].map((s) => (
                  <p key={s}>
                    {s}: {leads.filter((l) => l.status === s).length}
                  </p>
                ))}
              </>
            )}
            {tab === "usuarios" && (
              <>
                {users?.map((u) => (
                  <p key={String(u.email)}>
                    {String(u.email)} · {String(u.role)}
                  </p>
                ))}
                <MemberForm />
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
