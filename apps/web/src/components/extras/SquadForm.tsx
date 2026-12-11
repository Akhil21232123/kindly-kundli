"use client";
/** mode "create": name the squad + your own details. mode "join": ONLY your own details. Nicknames only. */
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Card, Checkbox, Icon, Mascot, StickyBar, TextInput } from "@/components/ds";
import { emptyPerson, PersonFields, personErrors, toBody, type Person, type PersonErrors } from "./PersonFields";
import { Reassure } from "./ui";
import { useStickyCta } from "./useStickyCta";

export default function SquadForm({ mode, squadId }: { mode: "create" | "join"; squadId?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [nameErr, setNameErr] = useState(false);
  const [p, setP] = useState<Person>(emptyPerson);
  const [errs, setErrs] = useState<PersonErrors>({});
  const [consent, setConsent] = useState(false);
  const [consentErr, setConsentErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const sticky = useStickyCta(formRef, btnRef);
  const cta = mode === "create" ? "Create squad — free" : "Join the squad";

  async function submit() {
    setErr(null);
    const e = personErrors(p);
    const noName = mode === "create" && !name.trim();
    setNameErr(noName); setErrs(e); setConsentErr(!consent);
    if (noName) { document.getElementById("squad-name")?.focus(); return; }
    const first = (["nick", "dob", "city"] as const).find((k) => e[k]);
    if (first) { document.getElementById(`squad-${first}`)?.focus(); return; }
    if (!consent) return;
    setBusy(true);
    const url = mode === "create" ? "/api/squad" : `/api/squad/${squadId}/join`;
    const body = mode === "create" ? { name: name.trim(), me: toBody(p), consent: true } : { me: toBody(p), consent: true };
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok && !j.already) { setErr(j.error ?? "Something broke. Try again."); setBusy(false); return; }
    router.push(`/squad/${j.id ?? squadId}`);
  }

  return (
    <div ref={formRef}>
      <Card elevation={3} className="space-y-6">
        <div className="flex items-center gap-3">
          <Mascot pose="listening" size={48} animated={false} decorative />
          <div>
            <p className="t-kicker">{mode === "create" ? "New squad" : "Squad invite"}</p>
            <p className="t-h4">{mode === "create" ? "Name it, then add yourself" : "Add only your own details"}</p>
          </div>
        </div>
        {mode === "create" && (
          <TextInput id="squad-name" label="Squad name" placeholder="e.g. Hostel B Menace" maxLength={24} value={name}
            autoComplete="off" valid={name.trim().length > 0} error={nameErr ? "Give your squad a name." : undefined}
            onChange={(e) => { setName(e.target.value); if (e.target.value.trim()) setNameErr(false); }} />
        )}
        <PersonFields p={p} set={(n) => { setP(n); if (Object.keys(errs).length) setErrs(personErrors(n)); }} mode="self" idPrefix="squad" errors={errs} />
        <p className="t-micro flex items-start gap-2 text-secondary">
          <Icon name="shield" size={16} className="mt-0.5 shrink-0 text-lime-400" />
          Your birth details stay private. Squad mates only ever see your nickname.
        </p>
        <Checkbox checked={consent} onChange={(v) => { setConsent(v); if (v) setConsentErr(false); }} error={consentErr ? "Tick this to continue." : undefined}>
          I&apos;m 18+. Details auto-delete in 30 days. <a href="/privacy" className="underline">Privacy</a>
        </Checkbox>
        <div className="space-y-3">
          <Button ref={btnRef} variant="primary" size="L" block loading={busy} loadingLabel="Adding you to the stars" onClick={submit}>{cta}</Button>
          <div aria-live="polite">{err && <p role="alert" className="t-micro flex items-center gap-2 text-error-400"><Icon name="alert" size={16} />{err}</p>}</div>
          <Reassure items={[{ icon: "login-off", text: "No login" }, { icon: "card-off", text: "Free to join" }, { icon: "lock", text: "Nicknames only" }]} />
        </div>
      </Card>
      <StickyBar visible={sticky} label={cta} loading={busy} onClick={submit} />
    </div>
  );
}
