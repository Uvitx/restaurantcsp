import { authClient, local, requireRole } from "./backend";
import { demoDb } from "./demo";
export async function mediaLibrary() {
  await requireRole();
  const builtin = [
    "hero",
    "cazuela",
    "pollo-arvejado",
    "lentejas",
    "entrada",
    "fondo",
    "postre",
    "empresa",
  ].map((n) => "/images/" + n + ".webp");
  if (local)
    return [
      ...builtin,
      ...demoDb()
        .prepare("SELECT name FROM media ORDER BY rowid DESC")
        .all()
        .map((row) => "/media/" + row.name),
    ];
  const client = await authClient();
  const names: string[] = [];
  let offset = 0;
  while (true) {
    const { data, error } = await client.storage.from("cms-media").list("", {
      limit: 100,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw error;
    names.push(...data.map((x) => "/media/" + x.name));
    if (data.length < 100) break;
    offset += 100;
  }
  return [...builtin, ...names];
}
