import { NextResponse, type NextRequest } from "next/server";

const YEAR = 60 * 60 * 24 * 365;
const CODE = /^(?:ca)?[a-z2-9]{6}$/; // lib/referral.ts CODE_RE (friend code, or a campus code with the "ca" prefix)

/**
 * Page loads only:
 * - kk_anon: give a first-time visitor their device id on the first page load, so it exists before any form posts.
 *   Before this, two API calls in flight on a first visit could each mint a different id and the later cookie won,
 *   leaving a just-made sky "owned" by an id the browser no longer had (QA v4.1 m6).
 * - aa_dev: a device id that survives sign-out (kk_anon doesn't), used only to stop self-referrals (lib/referral.ts).
 * - ?ref=<code> on any page (every share link carries the sharer's invite code): remember it for 30 days in aa_ref and
 *   drop it from the address bar, so a re-shared link doesn't carry someone else's code. Checked server-side later.
 */
export function proxy(req: NextRequest) {
  const secure = req.nextUrl.protocol === "https:";
  const ref = req.nextUrl.searchParams.get("ref");
  if (ref !== null) {
    const clean = req.nextUrl.clone();
    clean.searchParams.delete("ref");
    const res = NextResponse.redirect(clean, 307);
    if (CODE.test(ref)) {
      res.cookies.set("aa_ref", ref, { httpOnly: true, sameSite: "lax", secure, maxAge: 60 * 60 * 24 * 30, path: "/" });
      res.cookies.set("aa_invited", "1", { httpOnly: false, sameSite: "lax", secure, maxAge: 60 * 60 * 24 * 30, path: "/" });
    }
    return res;
  }
  const needAnon = !req.cookies.get("kk_anon");
  const needDev = !req.cookies.get("aa_dev");
  if (!needAnon && !needDev) return NextResponse.next();
  let res: NextResponse;
  if (needAnon) {
    const id = crypto.randomUUID();
    // the page rendering this very request sees the id too (forwarded on the request), and the browser keeps it
    const headers = new Headers(req.headers);
    headers.set("cookie", [req.headers.get("cookie"), `kk_anon=${id}`].filter(Boolean).join("; "));
    res = NextResponse.next({ request: { headers } });
    res.cookies.set("kk_anon", id, { httpOnly: true, sameSite: "lax", secure, maxAge: YEAR, path: "/" });
  } else res = NextResponse.next();
  if (needDev) res.cookies.set("aa_dev", crypto.randomUUID(), { httpOnly: true, sameSite: "lax", secure, maxAge: 2 * YEAR, path: "/" });
  return res;
}

export const config = {
  // page navigations only: not API routes, Next assets, or files with an extension (images, fonts, json)
  matcher: ["/((?!api/|_next/|.*\\..*).*)"],
};
