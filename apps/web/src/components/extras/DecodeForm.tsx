"use client";
/**
 * Kalesh Decoder form. Safety first: the context line + chips are checked with detectCrisis BEFORE any request
 * (and the server re-checks). On a hit: calm SafetyCard with helplines, no jokes, no charge, nothing stored.
 */
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Card, Checkbox, Chip, Icon, Mascot, StickyBar, TextInput } from "@/components/ds";
import { CHIP_ICON } from "./chipIcons";
import { track } from "@/lib/analytics";
import { CHIPS, type ChipId } from "@/lib/features/decodeCopy";
import { detectCrisis, type CrisisKind } from "@/lib/features/safety";
import { emptyPerson, PersonFields, personErrors, toBody, type Person, type PersonErrors } from "./PersonFields";
import { SafetyCard } from "./SafetyCard";
import { Reassure } from "./ui";
import { useStickyCta } from "./useStickyCta";


export default function DecodeForm({ scan }: { scan: { id: string; a: string; b: string } | null }) {
  const router = useRouter();
  const [a, setA] = useState<Person>(emptyPerson);
  const [b, setB] = useState<Person>(emptyPerson);
  const [useScan, setUseScan] = useState(!!scan);
  const [chips, setChips] = useState<ChipId[]>([]);
  const [context, setContext] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [chipErr, setChipErr] = useState(false);
  const [consentErr, setConsentErr] = useState(false);
  const [errA, setErrA] = useState<PersonErrors>({});
  const [errB, setErrB] = useState<PersonErrors>({});
  const [safety, setSafety] = useState<CrisisKind | null>(null);
  const started = useRef(false);
  const formRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const sticky = useStickyCta(formRef, btnRef);

  const begin = () => { if (!started.current) { started.current = true; track("decode_input_started"); } };
  const toggle = (c: ChipId) => {
    begin(); setChipErr(false);
    setChips((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : xs.length >= 3 ? xs : [...xs, c]));
  };

  function showSafety(kind: CrisisKind) {
    track("decode_safety_shown", { kind });
    setSafety(kind);
    window.scrollTo({ top: 0 });
  }

  async function submit() {
    setErr(null);
    // Safety before anything else: no validation nags, no request, no charge.
    const crisis = detectCrisis(context, chips.map((c) => CHIPS.find((x) => x.id === c)?.label).join(" "));
    if (crisis) return showSafety(crisis);
    const ea = useScan ? {} : personErrors(a), eb = useScan ? {} : personErrors(b);
    setErrA(ea); setErrB(eb); setChipErr(!chips.length); setConsentErr(!consent);
    if (!chips.length) { document.getElementById("kalesh-chips")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    const firstA = (["nick", "dob", "city"] as const).find((k) => ea[k]);
    const firstB = (["nick", "dob", "city"] as const).find((k) => eb[k]);
    if (firstA) { document.getElementById(`dec-a-${firstA}`)?.focus(); return; }
    if (firstB) { document.getElementById(`dec-b-${firstB}`)?.focus(); return; }
    if (!consent) return;
    setBusy(true);
    const body = useScan && scan ? { scan: scan.id } : { a: toBody(a), b: toBody(b) };
    const r = await fetch("/api/decode", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...body, chips, context: context.trim() || null, consent: true }),
    });
    const j = await r.json().catch(() => ({}));
    if (j.safety) { setBusy(false); return showSafety(j.safety); }
    if (!r.ok) { setBusy(false); setErr(j.error ?? "Something broke. Try again."); if (r.status === 403) setUseScan(false); return; }
    router.push(`/decode/${j.id}`);
  }

  if (safety) return <SafetyCard kind={safety} onBack={() => { setSafety(null); setContext(""); }} />;

  return (
    <div ref={formRef}>
      <Card elevation={3} className="space-y-6" onChangeCapture={begin}>
        <div className="flex items-center gap-3">
          <Mascot pose="listening" size={48} animated={false} decorative />
          <div>
            <p className="t-kicker">Kalesh Decoder</p>
            <p className="t-h4">What&apos;s the kalesh?</p>
          </div>
        </div>

        <div id="kalesh-chips" className="space-y-3">
          <p className="ds-field__label">Pick up to 3</p>
          <div className="ds-chips" role="group" aria-label="What's going on? Pick up to 3">
            {CHIPS.map((c) => (
              <Chip key={c.id} icon={CHIP_ICON[c.id]} aria-pressed={chips.includes(c.id)} className={chips.includes(c.id) ? "is-on" : ""}
                onClick={() => toggle(c.id)} disabled={!chips.includes(c.id) && chips.length >= 3}>
                {c.label}
              </Chip>
            ))}
          </div>
          <div aria-live="polite">{chipErr && <p className="ds-field__error"><Icon name="alert" size={16} />Pick what&apos;s going on (at least one).</p>}</div>
        </div>

        <TextInput id="dec-context" label="One line of context (optional)" placeholder="e.g. fight over momos" maxLength={140} value={context}
          helper="Never saved. We only read it to keep you safe." autoComplete="off" onChange={(e) => setContext(e.target.value)} />

        {scan && useScan ? (
          <div className="flex items-center justify-between gap-3 rounded-sm border border-subtle bg-surface-1 p-4">
            <div className="min-w-0">
              <p className="t-kicker">Using your check</p>
              <p className="t-h4 truncate">{scan.a} × {scan.b}</p>
            </div>
            <Button variant="tertiary" iconLeft="edit" onClick={() => setUseScan(false)}>Enter new</Button>
          </div>
        ) : (
          <>
            <fieldset className="space-y-4">
              <legend className="t-kicker mb-3 flex items-center gap-2"><Icon name="partner" size={16} />You</legend>
              <PersonFields p={a} set={(p) => { setA(p); if (Object.keys(errA).length) setErrA(personErrors(p)); }} mode="self" idPrefix="dec-a" errors={errA} />
            </fieldset>
            <div className="border-t border-subtle pt-6"><fieldset className="space-y-4">
              <legend className="t-kicker mb-3 flex items-center gap-2"><Icon name="crush" size={16} />Your person</legend>
              <PersonFields p={b} set={(p) => { setB(p); if (Object.keys(errB).length) setErrB(personErrors(p)); }} mode="other" idPrefix="dec-b" errors={errB}
                nickLabel="Their nickname" nickPh="e.g. Arjun" />
            </fieldset></div>
          </>
        )}

        <Checkbox checked={consent} onChange={(v) => { setConsent(v); if (v) setConsentErr(false); }} error={consentErr ? "Tick this to continue." : undefined}>
          I&apos;m 18+, and I&apos;m okay using the other person&apos;s birth details for a just-for-fun check. Auto-deleted in 30 days. <a href="/privacy" className="underline">Privacy</a>
        </Checkbox>

        <div className="space-y-3">
          <Button ref={btnRef} variant="primary" size="L" block loading={busy} loadingLabel="Reading today's sky" onClick={submit}>Decode it — free</Button>
          <div aria-live="polite">{err && <p role="alert" className="t-micro flex items-center gap-2 text-error-400"><Icon name="alert" size={16} />{err}</p>}</div>
          <Reassure items={[{ icon: "login-off", text: "No login" }, { icon: "card-off", text: "No card" }, { icon: "moon", text: "Both charts + today's sky" }]} />
        </div>
      </Card>
      <StickyBar visible={sticky} label="Decode it — free" loading={busy} onClick={submit} />
    </div>
  );
}
