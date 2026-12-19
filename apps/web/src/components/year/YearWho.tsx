"use client";
/** /forecast/new without a sky: "Whose year ahead?" Pick one of your skies, or enter someone new (the landing BirthForm). */
import { useRouter } from "next/navigation";
import { Caption, Title } from "@/components/film";
import { BirthForm } from "@/components/cosmic/BirthForm";
import { PersonList, type PersonItem } from "@/components/cosmic/PersonSwitch";
import { startNav } from "@/components/ux/NavProgress";

export function YearWho({ items, form }: { items: PersonItem[]; form: boolean }) {
  const router = useRouter();
  return (
    <div className="yq duo">
      <div className="yq-head duo-head">
        <p className="f-deva" lang="hi">आपका आने वाला साल</p>
        <Title size="l" as="h1">Whose <em>year ahead?</em></Title>
        {!form && <Caption>Pick a sky you made, or add someone new.</Caption>}
      </div>
      {form ? (
        <BirthForm geo={{ city: null, lat: 0, lon: 0, real: false }} title="Whose birth sky?" cta="See my year ahead"
          onBack={() => { const to = items.length ? "/forecast/new" : "/forecast"; startNav(to); router.push(to); }}
          onDone={(v) => { startNav(); router.push(`/forecast/new?c=${v.id}`); }} />
      ) : (
        <PersonList items={items} newHref="/forecast/new?new=1" />
      )}
    </div>
  );
}
