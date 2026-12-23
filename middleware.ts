import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { siteUrl } from "@/lib/site";

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const origin = siteUrl;
  const linkHeader = `<${origin}/llms.txt>; rel="llms", <${origin}/index.md>; rel="alternate"; type="text/markdown"`;

  // Agent-friendly homepage: RFC 8288 Link header for every request, and a
  // markdown representation when an agent asks for text/markdown.
  if (pathname === "/") {
    const wantsMarkdown = (request.headers.get("accept") ?? "").toLowerCase().includes("text/markdown");
    if (wantsMarkdown) {
      const url = request.nextUrl.clone();
      url.pathname = "/index.md";
      const response = NextResponse.rewrite(url);
      response.headers.set("Link", linkHeader);
      return response;
    }
    const response = NextResponse.next();
    response.headers.set("Link", linkHeader);
    return response;
  }

  if (!hasSupabaseConfig()) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    } },
  );
  const { data } = await supabase.auth.getClaims();
  if (request.nextUrl.pathname.startsWith("/admin") && !data?.claims && !request.nextUrl.pathname.startsWith("/admin/sign-in")) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/sign-in";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = { matcher: ["/", "/admin/:path*"] };
