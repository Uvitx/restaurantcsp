import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { adminOrigin, publicOrigin, siteForHost } from "./lib/domains";

const privateHeaders = {
  "X-Robots-Tag": "noindex, nofollow",
  "Cache-Control": "private, no-store",
};

export async function proxy(req: NextRequest) {
  const authority = req.headers.get("host");
  const site = siteForHost(authority);
  const { pathname, search } = req.nextUrl;
  const adminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  const asset = /^\/(?:_next\/|images\/|favicon\.ico$)/.test(pathname);
  const unavailable = () =>
    new NextResponse(null, { status: 404, headers: privateHeaders });

  if (site === "unknown") return unavailable();
  if (site === "www") {
    const target = new URL(publicOrigin);
    target.pathname = pathname;
    target.search = search;
    return NextResponse.redirect(target, 308);
  }
  if (site === "public" && adminPath) {
    if (!["GET", "HEAD"].includes(req.method)) return unavailable();
    const target = new URL(
      authority?.startsWith("vitrina.localhost")
        ? "http://" + authority.replace("vitrina.", "admin.")
        : adminOrigin,
    );
    target.pathname = pathname === "/admin" ? "/" : pathname;
    target.search = search;
    return NextResponse.redirect(target, {
      status: 307,
      headers: privateHeaders,
    });
  }
  if (site === "admin" && pathname === "/robots.txt") {
    return new NextResponse("User-agent: *\nDisallow: /\n", {
      headers: {
        ...privateHeaders,
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  }
  if (
    site === "admin" &&
    pathname !== "/" &&
    !adminPath &&
    !asset &&
    !pathname.startsWith("/media/")
  )
    return unavailable();

  const respond = () => {
    const options = { request: { headers: req.headers } };
    if (site === "admin" && pathname === "/") {
      const target = req.nextUrl.clone();
      target.pathname = "/admin";
      return NextResponse.rewrite(target, options);
    }
    return NextResponse.next(options);
  };
  let response = respond();
  if (process.env.SUPABASE_URL && !asset && (site === "admin" || adminPath)) {
    const client = createServerClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll: (values) => {
            for (const { name, value } of values) req.cookies.set(name, value);
            response = respond();
            for (const { name, value, options } of values)
              response.cookies.set(name, value, {
                ...options,
                httpOnly: true,
                sameSite: "lax",
                secure: !!process.env.VERCEL,
              });
          },
        },
      },
    );
    await client.auth.getUser();
  }
  if (site === "admin" || adminPath) {
    response.headers.set("X-Robots-Tag", privateHeaders["X-Robots-Tag"]);
    if (!asset)
      response.headers.set("Cache-Control", privateHeaders["Cache-Control"]);
  }
  if (site === "preview")
    response.headers.set("X-Robots-Tag", privateHeaders["X-Robots-Tag"]);
  return response;
}
export const config = { matcher: "/:path*" };
