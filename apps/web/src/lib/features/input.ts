import { z } from "zod";
import { cleanNick } from "./safety";

export const Nick = z.string().trim().min(1).max(24).refine(cleanNick, "Pick a different nickname.");
export const Birth = z.object({
  birth_date: z.iso.date(),
  birth_time: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  place_id: z.number().int().positive(),
});
export const PersonBody = Birth.extend({ nick: Nick });
export const strip = (p: z.infer<typeof Birth>) => ({ birth_date: p.birth_date, birth_time: p.birth_time, place_id: p.place_id });
export const ID_RE = /^[A-Za-z0-9]{6,16}$/;
export const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
