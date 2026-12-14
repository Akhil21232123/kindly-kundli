"use client";
/** Challenge link (/c/[id]): the friend enters ONLY their own details; the sharer's inputs never reach the browser. */
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Chips, StickyBar } from "@/components/ds";
import { track } from "@/lib/analytics";
import { emptyPerson, PersonFields, personErrors, toBody, type Person, type PersonErrors } from "./PersonFields";
import { AgeNotice, Err, Panel, Reassure } from "./ui";
import { useStickyCta } from "./useStickyCta";

type Mode = "friend" | "crush" | "partner" | "ex" | "cofounder" | "roommate";
const MODES: { value: Mode; label: string; icon: "bestie" | "crush" | "partner" | "ex" | "cofounder" | "roommate" }[] = [
  { value: "friend", label: "Bestie", icon: "bestie" }, { value: "crush", label: "Crush", icon: "crush" },
  { value: "partner", label: "Partner", icon: "partner" }, { value: "ex", label: "Ex", icon: "ex" },
  { value: "cofounder", label: "Cofounder", icon: "cofounder" }, { value: "roommate", label: "Roommate", icon: "roommate" },
];

export default function ChallengeForm({ scanId, sharerNick }: { scanId: string; sharerNick: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("friend");
  const [p, setP] = useState<Person>(emptyPerson);
  const [errs, setErrs] = useState<PersonErrors>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const sticky = useStickyCta(formRef, btnRef);
  const cta = "Reveal our score";

  async function submit() {
    setErr(null);
    const e = personErrors(p);
    setErrs(e);
    const first = (["nick", "dob", "city"] as const).find((k) => e[k]);
    if (first) { document.getElementById(`ch-${first}`)?.focus(); return; }
    setBusy(true);
    const r = await fetch("/api/referral/challenge", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ scanId, mode, consent: true, me: toBody(p) }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Something broke. Try again."); setBusy(false); return; }
    track("challenge_submitted");
    router.push(`/check/${j.id}`);
  }

  return (
    <div ref={formRef}>
      <Panel label="FORM CH · YOUR HALF ONLY" id={`VS ${sharerNick.toUpperCase()}`}>
        <Chips<Mode> label={`What is ${sharerNick} to you?`} value={mode} onChange={setMode} options={MODES.map(({ value, label }) => ({ value, label }))} />
        <PersonFields p={p} set={(n) => { setP(n); if (Object.keys(errs).length) setErrs(personErrors(n)); }} mode="self" idPrefix="ch" errors={errs} />
        <div className="space-y-3">
          <Button ref={btnRef} variant="primary" size="L" block loading={busy} loadingLabel="Reading the stars" onClick={submit}>{cta}</Button>
          <AgeNotice verb="revealing" whose="your" />
          <div aria-live="polite">{err && <Err>{err}</Err>}</div>
          <Reassure items={[{ text: "No login" }, { text: "No card" }, { text: `${sharerNick} never sees your birth details` }]} />
        </div>
      </Panel>
      <StickyBar visible={sticky} label={cta} loading={busy} onClick={submit} />
    </div>
  );
}
