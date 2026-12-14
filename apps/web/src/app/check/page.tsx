import type { Metadata } from "next";
import { Caption, EntertainmentNote, Title } from "@/components/film";
import { CheckFlow } from "@/components/check/CheckFlow";

export const metadata: Metadata = { title: "Kundli milan: match two skies", description: "36-point Guna Milan from both your real birth skies. Free to start." };

/** Standalone check form (links from My checks / the menu). Film style over a grained dark ground. */
export default function Page() {
  return (
    <main className="f-grain flex-1">
      <div className="mx-auto grid w-full max-w-[520px] gap-6 px-4 pb-16 pt-8 desk:pt-14">
        <div className="grid gap-2 text-center">
          <Caption>Kundli Milan · the love calculator with real maths</Caption>
          <Title size="l">Two birth skies. <em>One receipt.</em></Title>
        </div>
        <div id="check"><CheckFlow variant="inline" /></div>
      </div>
      <EntertainmentNote />
    </main>
  );
}
