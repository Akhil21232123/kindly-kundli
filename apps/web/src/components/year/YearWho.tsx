"use client";
/** /2027/new without a sky: "Whose 2027?" Pick one of your skies, or enter someone new (the landing BirthForm). */
import { useRouter } from "next/navigation";
import { Caption, Title } from "@/components/film";
import { BirthForm } from "@/components/cosmic/BirthForm";
import { PersonList, type PersonItem } from "@/components/cosmic/PersonSwitch";
import { startNav } from "@/components/ux/NavProgress";

export function YearWho({ items, form }: { items: PersonItem[]; form: boolean }) {
  const router = useRouter();
  return (
    <div className="yq">
      <div className="yq-head">
        <p className="f-deva" lang="hi">आपका 2027</p>
        <Title size="l" as="h1">Whose <em>2027?</em></Title>
        {!form && <Caption>Pick a sky you made, or add someone new.</Caption>}
      </div>
      {form ? (
        <BirthForm geo={{ city: null, lat: 0, lon: 0, real: false }} title="Whose birth sky?" cta="Next: four quick questions"
          onBack={() => { const to = items.length ? "/2027/new" : "/2027"; startNav(to); router.push(to); }}
          onDone={(v) => { startNav(); router.push(`/2027/new?c=${v.id}`); }} />
      ) : (
        <PersonList items={items} newHref="/2027/new?new=1" />
      )}
    </div>
  );
}
