import { publicOrigin } from "@/lib/domains";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      ...(process.env.SUPABASE_URL
        ? { allow: "/", disallow: ["/admin", "/media/"] }
        : { disallow: "/" }),
    },
    sitemap: publicOrigin + "/sitemap.xml",
  };
}
