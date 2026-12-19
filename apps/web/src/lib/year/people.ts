import "server-only";
import type { PersonItem } from "@/components/cosmic/PersonSwitch";
import { getServerUser } from "../auth-server";
import { listMySkies } from "../cosmic";
import { anonId } from "../server";

/** Every sky this person made, as "whose year ahead" choices: an existing reading opens, otherwise it is made straight away. */
export async function yearPeople(): Promise<PersonItem[]> {
  const [anon, user] = await Promise.all([anonId(false), getServerUser()]);
  const skies = await listMySkies(anon, user?.id ?? null);
  return skies.map((s) => ({
    id: s.id, nick: s.nick, sub: `${s.rashi} · ${s.yearId ? "year ahead ready" : "not read yet"}`,
    href: s.yearId ? `/forecast/${s.yearId}` : `/forecast/new?c=${s.id}`,
  }));
}
