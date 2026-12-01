import { z } from "zod";

export const photo = z
  .string()
  .regex(
    /^\/images\/[a-zA-Z0-9_-]+\.(webp|png|jpg)$|^\/media\/[a-f0-9-]{36}\.(webp|png|jpg)$/,
  );
export const blockSchema = z.object({
  label: z.string().max(80),
  title: z.string().min(1).max(130),
  text: z.string().max(1400),
  image: z.union([photo, z.literal("")]),
});
export const contentSchema = z.object({
  title: z.string().min(1).max(130),
  description: z.string().max(1400),
  seoTitle: z.string().max(100),
  seoDescription: z.string().max(220),
  blocks: z.array(blockSchema).max(40),
});
export type Content = z.infer<typeof contentSchema>;
export type Block = z.infer<typeof blockSchema>;
export const days = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
export const dayKeys = ["lunes", "martes", "miercoles", "jueves", "viernes"];
export const routes: Record<string, string> = {
  inicio: "/",
  menu: "/menu",
  nosotros: "/nosotros",
  empresas: "/empresas",
  galeria: "/galeria",
  promociones: "/promociones",
  contacto: "/contacto",
  cotizar: "/cotizar",
};
export const socialHosts: Record<string, string[]> = {
  WhatsApp: ["wa.me", "api.whatsapp.com"],
  Instagram: ["www.instagram.com", "instagram.com"],
  PedidosYa: ["www.pedidosya.cl", "pedidosya.cl"],
};
export function socialUrl(label: string, value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && socialHosts[label]?.includes(u.hostname)
      ? u.href
      : null;
  } catch {
    return null;
  }
}
function doc(
  title: string,
  description: string,
  blocks: Block[] = [],
): Content {
  return { title, description, seoTitle: "", seoDescription: "", blocks };
}
function block(label: string, title: string, text: string, image = ""): Block {
  return {
    label,
    title,
    text,
    image: image ? "/images/" + image + ".webp" : "",
  };
}
export const seed: Record<string, Content> = {
  destacados: doc("Destacados de la portada", "Atributos de nuestra cocina", [
    block("", "Cocina casera", "Recetas de tradición familiar"),
    block("", "Ingredientes frescos", "Selección para cada preparación"),
    block("", "Atención cercana", "Para personas y empresas"),
  ]),
  inicio: doc(
    "El sabor de casa,",
    "Cocina casera y alimentación para empresas en Cerrillos. Recetas de familia, preparadas cada día.",
    [block("COCINA DE TRADICIÓN FAMILIAR", "todos los días.", "", "hero")],
  ),
  menu: doc(
    "Nuestro menú",
    "Descubre nuestras preparaciones caseras y disfruta de una variedad de sabores cada día",
  ),
  nosotros: doc(
    "Nuestra cocina",
    "Somos Casino Sra. Pilar, una empresa gastronómica de Cerrillos, Santiago de Chile.",
    [
      block(
        "TRADICIÓN FAMILIAR",
        "El gusto de compartir la mesa",
        "Nuestra propuesta reúne recetas caseras y alimentación para equipos de trabajo en Cerrillos.",
        "hero",
      ),
    ],
  ),
  empresas: doc(
    "Alimentación para empresas",
    "Conversemos sobre las necesidades de tu equipo en Cerrillos y Santiago.",
    [
      block(
        "SERVICIOS EMPRESARIALES",
        "Un almuerzo pensado para tu equipo",
        "Cuéntanos cuántas personas almuerzan, dónde trabajan y con qué frecuencia necesitan el servicio.",
        "empresa",
      ),
    ],
  ),
  galeria: doc(
    "Galería de nuestra cocina",
    "Una selección visual de las preparaciones de nuestro menú.",
    [
      block("", "Cazuela de vacuno", "", "cazuela"),
      block("", "Arroz con pollo arvejado", "", "pollo-arvejado"),
      block("", "Lentejas con longaniza", "", "lentejas"),
    ],
  ),
  promociones: doc(
    "Promociones",
    "Descubre las propuestas especiales de nuestra cocina.",
    [
      block(
        "PROMOCIÓN DE MUESTRA",
        "Especial de la semana",
        "Consulta por la promoción de carne con puré de esta semana.",
        "fondo",
      ),
    ],
  ),
  contacto: doc(
    "Contacto",
    "Encuéntranos en Cerrillos, Santiago de Chile. Para consultas de alimentación empresarial, envíanos una solicitud.",
  ),
  cotizar: doc(
    "Cotiza para tu empresa",
    "Cuéntanos qué necesita tu equipo para preparar una propuesta de alimentación.",
  ),
  redes: doc(
    "Redes y pedidos",
    "Enlaces oficiales",
    Object.keys(socialHosts).map((label) => block(label, label, "")),
  ),
};
const cazuela = block(
  "",
  "Cazuela de vacuno",
  "Caldo de vacuno con papa, zapallo y choclo.",
  "cazuela",
);
const pollo = block(
  "",
  "Arroz con pollo arvejado",
  "Pollo guisado con arvejas, acompañado de arroz.",
  "pollo-arvejado",
);
const lentejas = block(
  "",
  "Lentejas con longaniza",
  "Guiso de lentejas con longaniza en rodajas.",
  "lentejas",
);
const platosDeMuestra = [
  [cazuela, pollo, lentejas],
  [pollo, lentejas],
  [cazuela, lentejas],
  [pollo, cazuela],
  [lentejas, pollo],
];
dayKeys.forEach((key, i) => {
  seed["menu-" + key] = doc(
    days[i],
    "Menú de demostración",
    platosDeMuestra[i],
  );
});
seed["menu-habituales"] = doc(
  "Nuestros clásicos",
  "Tus favoritos de siempre, disponibles de lunes a viernes",
  [
    block(
      "",
      "Carne al jugo con puré",
      "Carne cocida lentamente, servida con puré de papas.",
      "fondo",
    ),
    block(
      "",
      "Pollo al horno con papas",
      "Pollo dorado acompañado de papas rústicas.",
      "hero",
    ),
  ],
);
export const keys = Object.keys(seed);
export function chileDay(date = new Date()) {
  const short = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Santiago",
    weekday: "short",
  }).format(date);
  return ["Mon", "Tue", "Wed", "Thu", "Fri"].indexOf(short);
}
