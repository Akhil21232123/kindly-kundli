import { z } from "zod";
import { cleanNick } from "./safety";

// Full name since 19 Dec (owner: numerology needs it). Public share cards and link previews show the first name only
// (publicName), and the AI never sees names at all.
export const Nick = z.string().trim().min(1, "Add the full name.").max(60, "Keep the name to 60 characters.").refine(cleanNick, "Pick a different name.");
/** The first name only, for anything other people can see (share cards, link previews). */
export const publicName = (n: string | null | undefined) => (n ?? "").trim().split(/\s+/)[0]?.slice(0, 20) || "";
/** Birth dates from 1900 up to today (India time, +1 day of slack for other time zones). */
const realDate = (d: string) => d >= "1900-01-01" && d <= new Date(Date.now() + 86_400_000 * 1.5).toISOString().slice(0, 10);
export const Birth = z.object({
  birth_date: z.iso.date("Check the birth date.").refine(realDate, "Check the birth date."),
  birth_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Check the birth time.").nullable(),
  place_id: z.number("Pick the birth city from the list.").int().positive(),
});
/** First validation problem as plain words + which form field it belongs to (never raw validator text). */
export function firstIssue(e: z.ZodError, fallback: string): { error: string; field?: "nick" | "dob" | "time" | "place" } {
  const i = e.issues[0];
  const path = i?.path.map(String) ?? [];
  const field = path.includes("nick") ? "nick" : path.includes("birth_date") || path.includes("dob") ? "dob" : path.includes("birth_time") || path.includes("time") ? "time" : path.includes("place_id") ? "place" : undefined;
  const plain = i && /^(Add|Keep|Pick|Check)/.test(i.message) ? i.message : null;
  return { error: plain ?? fallback, field };
}
export const PersonBody = Birth.extend({ nick: Nick });
export const strip = (p: z.infer<typeof Birth>) => ({ birth_date: p.birth_date, birth_time: p.birth_time, place_id: p.place_id });
export const ID_RE = /^[A-Za-z0-9]{6,16}$/;
export const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
