"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpenText, Menu, X } from "lucide-react";
const links = [
  ["/", "Inicio"],
  ["/menu", "Menú"],
  ["/empresas", "Empresas"],
  ["/nosotros", "Nosotros"],
  ["/galeria", "Galería"],
  ["/contacto", "Contacto"],
];
export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="mobileToggle"
        aria-label="Abrir navegación"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav
        className={open ? "mainNav expanded" : "mainNav"}
        aria-label="Principal"
      >
        {links.map(([href, title]) => (
          <Link
            aria-current={path === href ? "page" : undefined}
            key={href}
            href={href}
            onClick={() => setOpen(false)}
          >
            {title}
          </Link>
        ))}
      </nav>
      <Link className="button headerQuote" href="/cotizar">
        <BookOpenText size={17} />
        Cotizar para empresas
      </Link>
    </>
  );
}
