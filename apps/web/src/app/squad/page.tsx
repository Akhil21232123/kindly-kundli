import type { Metadata } from "next";
import { Icon, type IconName } from "@/components/ds";
import { HeroMascot } from "@/components/extras/HeroMascot";
import SquadForm from "@/components/extras/SquadForm";
import { Gold, Hero, IconList, LandingGrid, Page } from "@/components/extras/ui";
import { TIERS, tierPrice } from "@/lib/pricing";

export const metadata: Metadata = { title: "Squad Report | AstroApocalypse", description: "Who's the Glue, who's the Drama Starter? Your friend group's kundli, decoded." };

const STEPS: { icon: IconName; title: string; body: string }[] = [
  { icon: "plus", title: "Create the squad", body: "Name it and add your own details." },
  { icon: "whatsapp", title: "Friends join by link", body: "Each adds only their own details." },
  { icon: "unlock", title: "One person unlocks", body: "Everyone in the squad sees it." },
];

export default function SquadPage() {
  return (
    <Page>
      <LandingGrid
        hero={
          <div className="flex flex-col items-center text-center desk:items-start desk:text-left">
            <HeroMascot pose="reveal" className="mb-5 desk:mb-8" />
            <Hero kicker={`Squad report · ${tierPrice("squad")} for ${TIERS.squad.people.toLowerCase()}`}
              title={<>Your squad&apos;s <Gold>kundli</Gold>, finally exposed.</>}
              lede="3 friends. Find the Glue, the Drama Starter and the Chaos Agent." />
          </div>
        }
        form={<SquadForm mode="create" />}
        below={
          <section aria-labelledby="how" className="space-y-6">
            <h2 id="how" className="t-h3">How it works</h2>
            <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-md border border-subtle bg-surface-1 p-4">
                  <div className="flex items-center gap-3">
                    <span className="t-data text-nebula-400">{String(i + 1).padStart(2, "0")}</span>
                    <Icon name={s.icon} size={20} className="text-gold-400" />
                  </div>
                  <p className="t-body-strong mt-3">{s.title}</p>
                  <p className="t-micro mt-1 text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
            <div className="rounded-md border border-subtle bg-surface-1 p-5">
              <p className="t-kicker mb-3">Unlocked for the whole squad · {tierPrice("squad")}{TIERS.squad.perPerson ? ` (${TIERS.squad.perPerson})` : ""}</p>
              <IconList tone="locked" items={[
                { icon: "score", text: "Group score out of 100" },
                { icon: "koota", text: "Who vibes with who, pair by pair" },
                { icon: "bestie", text: "Roles: Glue, Drama Starter, Chaos Agent" },
                { icon: "story", text: "Squad share card" },
              ]} />
            </div>
          </section>
        }
      />
    </Page>
  );
}
