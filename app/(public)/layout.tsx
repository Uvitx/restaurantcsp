import { Header, Footer } from "@/components/Public";
import { Analytics } from "@/components/Analytics";
export const dynamic = "force-dynamic";
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main id="contenido">{children}</main>
      <Footer />
      <Analytics />
    </>
  );
}
