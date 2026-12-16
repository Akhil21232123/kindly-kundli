/**
 * Daily: an honest reason to come back. Tomorrow's real 06:00 IST Chandra (same transits the meter uses), counted
 * from this Moon rashi with the same classical rule as the forecast (8th = Chandrashtama; 4th/12th heavier;
 * 1/3/6/7/10/11 lighter). No score for tomorrow, no cliffhanger: just where the Moon will be.
 */
import { RASHIS } from "@/lib/engagement/archetype";
import { getTransits } from "@/lib/engagement/server";
import { addDays } from "@/lib/engagement/time";
import "@/components/share/share.css";

const ORD = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];

export async function DailyTomorrow({ moon, day }: { moon: number; day: string }) {
  let t, now;
  try { [t, now] = await Promise.all([getTransits(addDays(day, 1)), getTransits(day)]); } catch { return null; }
  const m = t.planets.Moon;
  const same = now.planets.Moon?.sign_index === m?.sign_index;
  if (!m) return null;
  const house = ((m.sign_index - moon + 12) % 12) + 1;
  const feel = house === 8 ? "That is Chandrashtama, the one touchy stretch each month for you. Keep plans light and replies short."
    : house === 4 || house === 12 ? "That makes it a slightly heavier day by the old rules. Nothing dramatic."
    : [1, 3, 6, 7, 10, 11].includes(house) ? "That makes it a lighter day by the old rules."
    : "That makes it an in-between day by the old rules.";
  return (
    <section className="dk-next" aria-label="Tomorrow">
      <p className="f-cap">Tomorrow</p>
      <p>In the morning Chandra {same ? "is still in" : "moves to"} {m.rashi}{m.nakshatra ? ` (${m.nakshatra} nakshatra)` : ""}, the {ORD[house - 1]} house from your {RASHIS[moon]} Chandra. {feel} Tomorrow&apos;s full meter opens here after midnight.</p>
    </section>
  );
}
