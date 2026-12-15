import { NextResponse, type NextRequest } from "next/server";

/**
 * Give a first-time visitor their device id (kk_anon) on the first page load, so it exists before any form posts.
 * Before this, two API calls in flight on a first visit could each mint a different id and the later cookie won,
 * leaving a just-made sky "owned" by an id the browser no longer had (QA v4.1 m6). Pages only; no-op once set.
 */
export function proxy(req: NextRequest) {
  if (req.cookies.get("kk_anon")) return NextResponse.next();
  const id = crypto.randomUUID();
  // the page rendering this very request sees the id too (forwarded on the request), and the browser keeps it
  const headers = new Headers(req.headers);
  headers.set("cookie", [req.headers.get("cookie"), `kk_anon=${id}`].filter(Boolean).join("; "));
  const res = NextResponse.next({ request: { headers } });
  res.cookies.set("kk_anon", id, { httpOnly: true, sameSite: "lax", secure: req.nextUrl.protocol === "https:", maxAge: 60 * 60 * 24 * 365, path: "/" });
  return res;
}

export const config = {
  // page navigations only: not API routes, Next assets, or files with an extension (images, fonts, json)
  matcher: ["/((?!api/|_next/|.*\\..*).*)"],
};
