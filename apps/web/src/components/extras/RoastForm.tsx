"use client";
/** Rashi Roast form: who (me / a friend) · birth details · heat level · consent → POST /api/roast → /roast/[id]. */
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Card, Checkbox, Icon, Mascot, Segmented, StickyBar } from "@/components/ds";
import { track } from "@/lib/analytics";
import { emptyPerson, PersonFields, personErrors, toBody, type Person, type PersonErrors } from "./PersonFields";
import { Reassure } from "./ui";
import { useStickyCta } from "./useStickyCta";

const LEVELS = [
  { id: "mild", label: "Mild", note: "Gentle teasing. Safe for the family group." },
  { id: "medium", label: "Medium", note: "Bestie-level honesty." },
  { id: "spicy", label: "Spicy", note: "Cheeky. Still never cruel." },
] as const;
type Level = (typeof LEVELS)[number]["id"];

export default function RoastForm({ from }: { from: { id: string; nick: string } | null }) {
  const router = useRouter();
  const [subject, setSubject] = useState<"self" | "friend">("self");
  const [p, setP] = useState<Person>(emptyPerson);
  const [lvl, setLvl] = useState<Level>("medium");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<PersonErrors>({});
  const [consentErr, setConsentErr] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const started = useRef(false);
  const formRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const sticky = useStickyCta(formRef, btnRef);
  const self = subject === "self" || !!from;
  const level = LEVELS.find((l) => l.id === lvl)!;

  function set(next: Person) {
    setP(next);
    if (Object.keys(errs).length) setErrs(personErrors(next));
    if (!started.current) { started.current = true; track("roast_input_started", {}, from?.id); }
  }

  async function submit() {
    setErr(null);
    const e = personErrors(p);
    setErrs(e); setConsentErr(!consent);
    const first = (["nick", "dob", "city"] as const).find((k) => e[k]);
    if (first) { document.getElementById(`roast-${first}`)?.focus(); return; }
    if (!consent) return;
    setBusy(true);
    const r = await fetch("/api/roast", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...toBody(p), intensity: lvl, subject: self ? "self" : "friend", from: from?.id ?? null, consent: true }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Something broke. Try again."); setBusy(false); return; }
    router.push(`/roast/${j.id}`);
  }

  const cta = self ? "Roast me — free" : "Roast them — free";
  return (
    <div ref={formRef}>
      <Card elevation={3} className="space-y-6" onFocusCapture={() => setTyping(true)} onBlurCapture={() => setTyping(false)}>
        <div className="flex items-center gap-3">
          <Mascot pose={typing ? "listening" : "hero"} size={48} animated={false} decorative />
          <div>
            <p className="t-kicker">Rashi Roast</p>
            <p className="t-h4">{from ? "Your details, your roast" : "Who's getting roasted?"}</p>
          </div>
        </div>

        {!from && (
          <div className="space-y-2">
            <Segmented<"self" | "friend"> label="Who's getting roasted?" value={subject} onChange={setSubject}
              options={[{ value: "self", label: "Roast me", icon: "flame" }, { value: "friend", label: "Roast a friend", icon: "bestie" }]} />
            {!self && (
              <p className="t-micro flex items-start gap-2 text-secondary">
                <Icon name="info" size={16} className="mt-0.5 shrink-0 text-info-400" />
                Only roast friends who are in on the joke. Better: roast yourself, then send them the link so they enter their own details.
              </p>
            )}
          </div>
        )}

        <PersonFields p={p} set={set} mode={self ? "self" : "other"} idPrefix="roast" errors={errs}
          nickLabel={self ? "Your name or nickname" : "Their nickname"} nickPh={self ? "e.g. Riya" : "e.g. Kabir"} />

        <div className="space-y-2">
          <p className="ds-field__label" id="heat-label">Heat level</p>
          <Segmented<Level> label="Heat level" value={lvl} onChange={setLvl}
            options={LEVELS.map((l) => ({ value: l.id, label: l.label }))} />
          <p className="t-micro flex items-center gap-2 text-muted"><Icon name="flame" size={16} className="text-saffron-500" />{level.note}</p>
        </div>

        <Checkbox checked={consent} onChange={(v) => { setConsent(v); if (v) setConsentErr(false); }} error={consentErr ? "Tick this to continue." : undefined}>
          I&apos;m 18+{!self && ", and my friend is okay with me using their birth details for a just-for-fun roast"}. Details auto-delete in 30 days. <a href="/privacy" className="underline">Privacy</a>
        </Checkbox>

        <div className="space-y-3">
          <Button ref={btnRef} variant="primary" size="L" block loading={busy} loadingLabel="Sharpening the roast" onClick={submit}>{cta}</Button>
          <div aria-live="polite">{err && <p role="alert" className="t-micro flex items-center gap-2 text-error-400"><Icon name="alert" size={16} />{err}</p>}</div>
          <Reassure items={[{ icon: "login-off", text: "No login" }, { icon: "card-off", text: "No card" }, { icon: "shield", text: "Never caste, religion or looks" }]} />
        </div>
      </Card>
      <StickyBar visible={sticky} label={cta} loading={busy} onClick={submit} />
    </div>
  );
}
