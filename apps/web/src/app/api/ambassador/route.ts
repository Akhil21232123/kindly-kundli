import { z } from "zod";
import { applyAmbassador } from "@/lib/ambassador";
import { getServerUser } from "@/lib/auth-server";
import { ipOf } from "@/lib/features/input";
import { cleanNick } from "@/lib/features/safety";
import { rateLimit } from "@/lib/server";

/** Campus ambassador application. Signed-in only (the campus code belongs to the account). Stored privately. */
const Body = z.object({
  name: z.string().trim().min(2, "Add your name.").max(60, "Keep the name to 60 characters.").refine(cleanNick, "Check your name."),
  college: z.string().trim().min(2, "Add your college.").max(100, "Keep the college name to 100 characters."),
  email: z.email("Check the email address.").max(120),
});

export async function POST(req: Request) {
  if (!rateLimit("amb:" + ipOf(req), 5, 60_000)) return Response.json({ error: "Too many tries. Give it a minute." }, { status: 429 });
  const user = await getServerUser();
  if (!user) return Response.json({ error: "Sign in with Google first.", signup: true }, { status: 401 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: p.error.issues[0]?.message ?? "Check the details." }, { status: 400 });
  const code = await applyAmbassador(user.id, p.data);
  return Response.json({ code });
}
