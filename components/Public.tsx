import Image from "next/image";
import Link from "next/link";
import {
  MapPin,
  ChefHat,
  UtensilsCrossed,
  BriefcaseBusiness,
  CalendarDays,
  HeartHandshake,
  Leaf,
  Camera,
  Clock3,
  BookOpen,
  CalendarRange,
} from "lucide-react";
import { content, local, customPages } from "@/lib/backend";
import {
  type Content,
  type Block,
  days,
  dayKeys,
  chileDay,
  socialUrl,
} from "@/lib/content";
import { Nav } from "./Nav";
export function Photo({
  src,
  alt,
  hero = false,
}: {
  src: string;
  alt: string;
  hero?: boolean;
}) {
  return (
    <Image
      src={src || "/images/hero.webp"}
      alt={alt}
      fill
      sizes={hero ? "100vw" : "(max-width: 700px) 100vw, 36vw"}
      priority={hero}
      unoptimized={src.startsWith("/media/")}
      style={{ objectFit: "cover" }}
    />
  );
}
export async function Header() {
  const social = await content("redes");
  const insta = social.blocks.find((b) => b.label === "Instagram");
  return (
    <>
      <div className="utility">
        <div className="wrap">
          <span>
            <MapPin size={14} />
            Cerrillos, Santiago de Chile
          </span>
          <span>
            {insta && socialUrl(insta.label, insta.text) ? (
              <a href={insta.text}>
                <Camera size={14} />
                Instagram
              </a>
            ) : (
              <>
                <ChefHat size={15} />
                Cocina de tradición familiar
              </>
            )}
          </span>
        </div>
      </div>
      <header className="top">
        <div className="wrap">
          <Link href="/" aria-label="Casino Sra. Pilar, inicio">
            <Image
              src="/images/logo.png"
              width={76}
              height={67}
              alt="Casino Sra. Pilar"
            />
          </Link>
          <Nav />
        </div>
      </header>
    </>
  );
}
export async function Footer() {
  const social = await content("redes");
  return (
    <footer>
      <div className="wrap footerInner">
        <div>
          <b>Casino Sra. Pilar</b>
          <p>Cerrillos, Santiago de Chile</p>
        </div>
        <div>
          {(await customPages()).map((p) => (
            <Link key={p.key} href={"/" + p.key.slice(7)}>
              {p.title}
            </Link>
          ))}
          <Link href="/promociones">Promociones</Link>
          <Link href="/contacto">Contacto</Link>
          {social.blocks.map((b) => {
            const url = socialUrl(b.label, b.text);
            return (
              url && (
                <a key={b.label} href={url}>
                  {b.label}
                </a>
              )
            );
          })}
        </div>
      </div>
      {local && (
        <small className="wrap demo">
          Versión de demostración · Menús, fotografías y promociones
          ilustrativos.
        </small>
      )}
    </footer>
  );
}
export function Hero({ doc }: { doc: Content }) {
  const hero = doc.blocks[0];
  return (
    <section className="hero">
      <Photo src={hero?.image || "/images/hero.webp"} alt="" hero />
      <div className="shade" />
      <div className="wrap heroInner">
        <div className="eyebrow light">
          <span />
          {hero?.label}
        </div>
        <h1>
          {doc.title}
          <br />
          <em>{hero?.title}</em>
        </h1>
        <p>{doc.description}</p>
        <div className="actions">
          <Link className="button" href="#menu">
            <UtensilsCrossed size={18} />
            Ver menú del día
          </Link>
          <Link className="button glass" href="/empresas">
            <BriefcaseBusiness size={18} />
            Servicios para empresas
          </Link>
        </div>
      </div>
    </section>
  );
}
export async function Values() {
  const values = await content("destacados");
  const icons = [ChefHat, Leaf, HeartHandshake];
  return (
    <div className="values">
      <div className="wrap">
        {values.blocks.map(({ title, text: sub }, index) => {
          const I = icons[index % icons.length];
          return (
            <div className="value" key={String(title)}>
              <I aria-hidden="true" />
              <div>
                <strong>{String(title)}</strong>
                <small>{String(sub)}</small>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
export function Cards({ blocks }: { blocks: Block[] }) {
  return (
    <div className="cards">
      {blocks.map((b, i) => (
        <article className="card" key={i}>
          {b.image && (
            <div className="cardPhoto">
              <Photo src={b.image} alt={b.title} />
              {b.label && <span className="tag">{b.label}</span>}
            </div>
          )}
          <div className="cardBody">
            {!b.image && <small>{b.label}</small>}
            <h3>{b.title}</h3>
            {b.text && <p>{b.text}</p>}
          </div>
        </article>
      ))}
    </div>
  );
}
export async function MenuSection({
  weekly = false,
  selected,
}: {
  weekly?: boolean;
  selected?: string;
}) {
  const today = chileDay();
  const idx =
    selected && dayKeys.includes(selected)
      ? dayKeys.indexOf(selected)
      : Math.max(0, today);
  const [d, m, habituales] = await Promise.all([
    content("menu-" + dayKeys[idx]),
    content("menu"),
    content("menu-habituales"),
  ]);
  return (
    <section className="menuSection wrap" id="menu">
      <div className="eyebrow">
        <span />
        {weekly ? "NUESTRA COCINA" : "FRESCO CADA DÍA"}
      </div>
      <div className="sectionHeading">
        <div>
          {weekly ? <h1>{m.title} semanal</h1> : <h2>Menú del día</h2>}
          <p>{m.description}</p>
        </div>
        {!weekly && (
          <Link className="outline" href="/menu">
            <CalendarRange size={17} />
            Ver menú semanal
          </Link>
        )}
      </div>
      {weekly ? (
        <nav className="tabs" aria-label="Día del menú">
          {days.map((day, i) => (
            <Link
              aria-current={idx === i ? "page" : undefined}
              key={day}
              href={"/menu?dia=" + dayKeys[i]}
            >
              {day}
            </Link>
          ))}
        </nav>
      ) : (
        <div className="dayLine">
          <CalendarDays size={15} />
          {today < 0
            ? "Próximo lunes"
            : new Intl.DateTimeFormat("es-CL", {
                weekday: "long",
                day: "numeric",
                month: "long",
                timeZone: "America/Santiago",
              }).format(new Date())}
          <i />
          {d.description}
        </div>
      )}
      {weekly && (
        <h2 className="dishHeading">
          Menú del {days[idx].toLocaleLowerCase("es-CL")}
        </h2>
      )}
      {d.blocks.length > 0 ? (
        <Cards blocks={d.blocks} />
      ) : (
        <p>Aún no se han publicado los platos de este día.</p>
      )}
      {habituales.blocks.length > 0 && (
        <section className="habituales">
          <h2 className="dishHeading">{habituales.title}</h2>
          {habituales.description && <p>{habituales.description}</p>}
          <Cards blocks={habituales.blocks} />
        </section>
      )}
      {weekly && m.blocks.length > 0 && <Cards blocks={m.blocks} />}
      {weekly && (
        <p className="muted">
          <Clock3 size={15} /> {d.description} · Lunes a viernes
        </p>
      )}
    </section>
  );
}
export function Feature({ doc }: { doc: Content }) {
  const b = doc.blocks[0];
  return (
    <section className="feature wrap">
      <div className="featurePhoto">
        <Photo src={b?.image || "/images/empresa.webp"} alt={b?.title || ""} />
      </div>
      <div>
        <div className="eyebrow">
          <span />
          {b?.label || "EMPRESAS"}
        </div>
        <h2>{b?.title || doc.title}</h2>
        <p>{b?.text || doc.description}</p>
        <Link className="button" href="/cotizar">
          <BookOpen size={17} />
          Solicitar cotización
        </Link>
      </div>
    </section>
  );
}
