import type { NextConfig } from "next";
if (process.env.VERCEL) {
  const required = [
    "SUPABASE_URL",
    "SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SECRET_KEY",
    "LEAD_HASH_SECRET",
  ];
  const missing = required.filter((key) => !process.env[key]?.trim());
  if (missing.length)
    throw Error(
      "Configura las variables de servidor de Vercel: " + missing.join(", "),
    );
}
const config: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};
export default config;
