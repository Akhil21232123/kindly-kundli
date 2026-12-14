import type { Metadata } from "next";
import { EntertainmentNote, Title } from "@/components/film";
import { CheckFlow } from "@/components/check/CheckFlow";

export const metadata: Metadata = { title: "Kundli milan: match two skies", description: "36-point Guna Milan from both your real birth skies. Free to start." };

/** Standalone check form (links from My checks / the menu). Film style over a grained dark ground. */
export default function Page() {
  return (
    <main className="f-grain flex-1">
      <div className="mx-auto grid w-full max-w-[520px] gap-6 px-4 pb-16 pt-8 desk:pt-14">
        <div className="grid gap-3">
          <p className="f-deva" lang="hi">कुंडली मिलान</p>
          <Title size="l">Two birth skies. <em>One receipt.</em></Title>
          <p className="ck-lede">Both your real Moons on one sky: 36 gunas, Mangal Dosh, Nadi and Bhakoot, roasted for both of you. The score stays sealed until one of you opens it.</p>
        </div>
        <div id="check"><CheckFlow variant="inline" /></div>
      </div>
      <EntertainmentNote />
    </main>
  );
}
