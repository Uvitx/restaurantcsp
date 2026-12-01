// Run only against the dedicated staging project from a local Next.js server.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { chromium } from "@playwright/test";

const env = process.env;
const ref = env.STAGING_PROJECT_REF;
assert.ok(ref && /^[a-z]{20}$/.test(ref), "Configura STAGING_PROJECT_REF.");
assert.equal(env.SUPABASE_URL, "https://" + ref + ".supabase.co");
for (const key of [
  "SUPABASE_SECRET_KEY",
  "SUPABASE_PUBLISHABLE_KEY",
  "QA_ADMIN_EMAIL",
  "QA_ADMIN_PASSWORD",
  "QA_EDITOR_EMAIL",
  "QA_EDITOR_PASSWORD",
]) {
  assert.ok(env[key], "Falta " + key);
}
const port = Number(env.QA_PORT || 3021);
assert.ok(Number.isInteger(port) && port > 0 && port < 65536);
const publicSite = "http://vitrina.localhost:" + port;
const adminSite = "http://admin.localhost:" + port;
const slug = "qa-" + randomUUID();
const key = "pagina-" + slug;
const filename = randomUUID() + ".png";
const doc = {
  title: "Página de prueba",
  description: "",
  seoTitle: "",
  seoDescription: "",
  blocks: [
    {
      label: "",
      title: "Imagen de prueba",
      text: "",
      image: "/media/" + filename,
    },
  ],
};
function client() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const editor = client();
const anon = client();
const { error: loginError } = await editor.auth.signInWithPassword({
  email: env.QA_EDITOR_EMAIL,
  password: env.QA_EDITOR_PASSWORD,
});
assert.ifError(loginError);
const { data: role, error: roleError } = await editor
  .from("members")
  .select("role")
  .single();
assert.ifError(roleError);
assert.equal(role.role, "editor");
const anonymousDrafts = await anon.from("drafts").select("key").eq("key", key);
assert.ok(anonymousDrafts.error || anonymousDrafts.data?.length === 0);
const { data: quotes, error: quoteError } = await editor
  .from("quotes")
  .select("id")
  .limit(1);
assert.ok(quoteError || quotes?.length === 0);
const browser = await chromium.launch(
  env.QA_CHROME_PATH ? { executablePath: env.QA_CHROME_PATH } : {},
);
console.log("Documento e imagen de prueba:", key, filename);
try {
  const page = await browser.newPage(),
    visitor = await browser.newPage();
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgQIAKfZsAAAAAElFTkSuQmCC",
    "base64",
  );
  const { error: uploadError } = await editor.storage
    .from("cms-media")
    .upload(filename, png, { contentType: "image/png" });
  assert.ifError(uploadError);
  const draft = await editor.rpc("save_document", {
    doc_key: key,
    new_body: doc,
    publish_now: false,
  });
  assert.ifError(draft.error);
  const denied = await editor.rpc("save_document", {
    doc_key: key,
    new_body: doc,
    publish_now: true,
  });
  assert.ok(denied.error, "El editor consiguió publicar.");
  assert.equal((await visitor.goto(publicSite + "/" + slug)).status(), 404);
  assert.equal(
    (await visitor.request.get(publicSite + "/media/" + filename)).status(),
    404,
  );
  await page.goto(adminSite);
  await page.locator("[name=email]").fill(env.QA_ADMIN_EMAIL);
  await page.locator("[name=password]").fill(env.QA_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.getByRole("link", { name: "Páginas y SEO" }).waitFor();
  await page.goto(adminSite + "/admin?tab=paginas&doc=" + key);
  await page
    .getByLabel("Título", { exact: true })
    .fill("Publicación verificada desde el CMS");
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await page.getByText("Cambios publicados.").waitFor();
  assert.equal((await visitor.goto(publicSite + "/" + slug)).status(), 200);
  assert.equal(
    await visitor.locator("h1").innerText(),
    "Publicación verificada desde el CMS",
  );
  const image = await visitor.request.get(publicSite + "/media/" + filename);
  assert.equal(image.status(), 200);
  assert.deepEqual(await image.body(), png);
  assert.ok(
    (
      await (await visitor.request.get(publicSite + "/sitemap.xml")).text()
    ).includes("/" + slug),
  );
  await visitor.goto(publicSite + "/cotizar");
  await visitor.locator("[name=company]").fill(slug);
  await visitor.locator("[name=name]").fill("Contacto ficticio");
  await visitor.locator("[name=email]").fill("qa@example.invalid");
  await visitor.locator("[name=people]").fill("10");
  await visitor.getByRole("button", { name: "Enviar solicitud" }).click();
  await visitor.getByText("Solicitud recibida").waitFor();
  await page.getByRole("link", { name: "Cotizaciones", exact: true }).click();
  await page.getByText(slug, { exact: true }).waitFor();
  for (const guest of [anon, editor]) {
    const hidden = await guest
      .from("quotes")
      .select("id")
      .eq("data->>company", slug);
    assert.ok(hidden.error || hidden.data?.length === 0);
  }
  console.log(
    "OK Auth, editor, publicación CMS, vitrina, sitemap, Storage y cotizaciones privadas.",
  );
} finally {
  await browser.close();
  if (env.SUPABASE_SECRET_KEY) {
    const service = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false },
    });
    const quoteCleanup = await service
      .from("quotes")
      .delete()
      .eq("data->>company", slug);
    assert.ifError(quoteCleanup.error);
    for (const table of ["published", "drafts"]) {
      const { error } = await service.from(table).delete().eq("key", key);
      assert.ifError(error);
    }
    const { error } = await service.storage
      .from("cms-media")
      .remove([filename]);
    assert.ifError(error);
  }
}
