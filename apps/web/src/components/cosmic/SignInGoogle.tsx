"use client";
import { useState } from "react";
import { Btn } from "@/components/film";
import { authAvailable, signInWithGoogle } from "@/lib/auth-client";

export function SignInGoogle({ next = "/me" }: { next?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!authAvailable()) return null;
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <Btn variant="line" block glyph="G" busy={busy} onClick={async () => { setBusy(true); try { await signInWithGoogle(next); } catch { setErr("Google sign-in didn't open. Try again."); setBusy(false); } }}>Keep them on every phone (Google)</Btn>
      {err && <p className="hf-error" role="alert">{err}</p>}
    </div>
  );
}
