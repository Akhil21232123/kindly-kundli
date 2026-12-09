// All engagement "days" are IST calendar days (YYYY-MM-DD). Pure, safe on client and server.
const IST_MS = 5.5 * 3600 * 1000;

export const todayIST = (now = Date.now()) => new Date(now + IST_MS).toISOString().slice(0, 10);

export function addDays(day: string, n: number) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Monday (IST) of the week containing `day`. Leaderboards reset Monday 00:00 IST. */
export function weekStartIST(day = todayIST()) {
  const dow = new Date(day + "T00:00:00Z").getUTCDay(); // 0 = Sunday
  return addDays(day, -((dow + 6) % 7));
}

export const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));

export function prettyDay(day: string) {
  return new Date(day + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}
