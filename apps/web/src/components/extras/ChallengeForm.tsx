"use client";
/** Challenge link (/c/[id]): the friend enters ONLY their own details; the sharer's inputs never reach the browser. */
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Card, Checkbox, Chips, Icon, Mascot, StickyBar } from "@/components/ds";
import { track } from "@/lib/analytics";
import { emptyPerson, PersonFields, personErrors, toBody, type Person, type PersonErrors } from "./PersonFields";
import { Reassure } from "./ui";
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
  const [consent, setConsent] = useState(false);
  const [consentErr, setConsentErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const sticky = useStickyCta(formRef, btnRef);
  const cta = "Reveal our score";

  async function submit() {
    setErr(null);
    const e = personErrors(p);
    setErrs(e); setConsentErr(!consent);
    const first = (["nick", "dob", "city"] as const).find((k) => e[k]);
    if (first) { document.getElementById(`ch-${first}`)?.focus(); return; }
    if (!consent) return;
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
      <Card elevation={3} className="space-y-6">
        <div className="flex items-center gap-3">
          <Mascot pose="listening" size={48} animated={false} decorative />
          <div>
            <p className="t-kicker">Your half only</p>
            <p className="t-h4">What is {sharerNick} to you?</p>
          </div>
        </div>
        <Chips<Mode> label={`What is ${sharerNick} to you?`} value={mode} onChange={setMode} options={MODES} />
        <PersonFields p={p} set={(n) => { setP(n); if (Object.keys(errs).length) setErrs(personErrors(n)); }} mode="self" idPrefix="ch" errors={errs} />
        <Checkbox checked={consent} onChange={(v) => { setConsent(v); if (v) setConsentErr(false); }} error={consentErr ? "Tick this to continue." : undefined}>
          I&apos;m 18+ and okay using my birth details for a just-for-fun check. {sharerNick} will not see your birth details. Auto-deleted in 30 days. <a href="/privacy" className="underline">Privacy</a>
        </Checkbox>
        <div className="space-y-3">
          <Button ref={btnRef} variant="primary" size="L" block loading={busy} loadingLabel="Reading the stars" onClick={submit}>{cta}</Button>
          <div aria-live="polite">{err && <p role="alert" className="t-micro flex items-center gap-2 text-error-400"><Icon name="alert" size={16} />{err}</p>}</div>
          <Reassure items={[{ icon: "login-off", text: "No login" }, { icon: "card-off", text: "No card" }, { icon: "clock", text: "Result in 30 sec" }]} />
        </div>
      </Card>
      <StickyBar visible={sticky} label={cta} loading={busy} onClick={submit} />
    </div>
  );
}
