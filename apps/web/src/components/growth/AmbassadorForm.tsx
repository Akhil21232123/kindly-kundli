"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Btn, Panel } from "@/components/film";
import { TextInput, toast } from "@/components/ds";
import { waLink } from "@/lib/share";
import { postJSON } from "@/lib/net";
import { signInWithGoogle } from "@/lib/auth-client";
import "./growth.css";

export function AmbassadorSignIn() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <Btn block glyph="→" busy={busy} onClick={async () => {
        setBusy(true);
        try { await signInWithGoogle("/ambassador"); } catch { setErr("Google sign-in didn't open. Check your connection and try again."); setBusy(false); }
      }}>Continue with Google to apply</Btn>
      {err && <p className="hf-error" role="alert">{err}</p>}
    </>
  );
}

export function AmbassadorForm({ email }: { email: string | null }) {
  const router = useRouter();
  const [f, setF] = useState({ name: "", college: "", email: email ?? "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    const r = await postJSON("/api/ambassador", f, "Couldn't send that. Try again.");
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    router.refresh();
  }
  return (
    <Panel as="form" className="ex-form" onSubmit={submit} noValidate>
      <TextInput id="amb-name" label="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={60} autoComplete="name" />
      <TextInput id="amb-college" label="College" value={f.college} onChange={(e) => setF({ ...f, college: e.target.value })} maxLength={100} />
      <TextInput id="amb-email" label="Email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={120} autoComplete="email" />
      {err && <p className="hf-error" role="alert">{err}</p>}
      <Btn type="submit" block glyph="→" busy={busy}>Apply and get my campus link</Btn>
    </Panel>
  );
}

export function AmbassadorShare({ link }: { link: string }) {
  const text = "Real Vedic astrology from your birth sky, in plain English. Free to start:";
  return (
    <div className="sk-row">
      <Btn block glyph="↗" onClick={async () => {
        try {
          if (navigator.share) { await navigator.share({ text, url: link }); return; }
          await navigator.clipboard.writeText(link); toast("Link copied.", { tone: "success" });
        } catch { /* cancelled */ }
      }}>Share my campus link</Btn>
      <a className="f-btn f-btn--line" href={waLink(text, link)} target="_blank" rel="noopener noreferrer"><span>WhatsApp</span></a>
    </div>
  );
}
