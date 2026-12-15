import { NextResponse } from "next/server";
import { CODE_RE, REF_COOKIE } from "@/lib/referral";

// GET /r/<code> → a friend's invite link: remember the code for 30 days (checked server-side at sign-up / checkout;
// self-referrals are ignored there), then land on home. `aa_invited` (readable) lets home say once what the invite gives.
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const url = new URL(req.url);
  const res = NextResponse.redirect(new URL("/", url.origin), 307);
  const c = code.toLowerCase();
  if (CODE_RE.test(c)) {
    const secure = url.protocol === "https:";
    res.cookies.set(REF_COOKIE, c, { httpOnly: true, sameSite: "lax", secure, maxAge: 60 * 60 * 24 * 30, path: "/" });
    res.cookies.set("aa_invited", "1", { httpOnly: false, sameSite: "lax", secure, maxAge: 60 * 60 * 24 * 30, path: "/" });
  }
  return res;
}
