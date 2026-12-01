// SQL portable; no necesita conexión ni claves.
import { seed } from "../lib/content.ts";
const quote = (s: string) => "'" + s.replaceAll("'", "''") + "'";
console.log("begin;");
for (const [key, doc] of Object.entries(seed)) {
  for (const table of ["drafts", "published"])
    console.log(
      "insert into public." +
        table +
        " (key,body) values (" +
        quote(key) +
        "," +
        quote(JSON.stringify(doc)) +
        "::jsonb) on conflict (key) do nothing;",
    );
}
console.log("commit;");
