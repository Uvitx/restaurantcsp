import { publicOrigin } from "@/lib/domains";
import type { Metadata } from "next";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/playfair-display/latin-600.css";
import "@fontsource/playfair-display/latin-500-italic.css";
import "./globals.css";
export const metadata: Metadata = {
  metadataBase: new URL(publicOrigin),
  title: "Casino Sra. Pilar",
  icons: { icon: "/images/logo.png" },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL">
      <body>
        <a className="skip" href="#contenido">
          Saltar al contenido
        </a>
        {children}
      </body>
    </html>
  );
}
