// Canonical origins belong to this application only.
export const publicOrigin = "https://casinosrapilar.com";
export const adminOrigin = "https://admin.casinosrapilar.com";

export function siteForHost(authority: string | null) {
  const host = (authority ?? "").toLowerCase().replace(/:\d+$/, "");
  switch (host) {
    case "casinosrapilar.com":
      return "public";
    case "www.casinosrapilar.com":
      return "www";
    case "admin.casinosrapilar.com":
      return "admin";
  }
  if (!process.env.VERCEL) {
    if (["localhost", "127.0.0.1", "[::1]"].includes(host)) return "local";
    if (host === "admin.localhost") return "admin";
    if (host === "vitrina.localhost") return "public";
  }
  if (
    process.env.VERCEL_ENV === "preview" &&
    host &&
    host === process.env.VERCEL_URL
  )
    return "preview";
  return "unknown";
}

export function acceptsAdmin(authority: string | null) {
  const site = siteForHost(authority);
  return site === "admin" || site === "local" || site === "preview";
}
