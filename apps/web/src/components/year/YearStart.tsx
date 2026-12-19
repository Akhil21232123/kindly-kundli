"use client";
/**
 * The year ahead straight from birth details (owner, 19 Dec: no questionnaire). On open it asks the server to compute
 * and write the year for this sky, shows the loader meanwhile, then lands on the reading. A failure offers "Try again".
 */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { Btn, Caption } from "@/components/film";
import { postJSON } from "@/lib/net";

export function YearStart({ cosmicId, nick, person }: { cosmicId: string; nick: string; person?: ReactNode }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const started = useRef(false);
  const go = useCallback(async () => {
    setErr(null);
    const r = await postJSON<{ id: string }>("/api/year", { cosmic_id: cosmicId }, undefined, true);
    if (!r.ok) { setErr(r.error); started.current = false; return; }
    router.replace(`/forecast/${r.data.id}`);
  }, [cosmicId, router]);
  useEffect(() => { if (started.current) return; started.current = true; void go(); }, [go]);
  return (
    <div className="yq">
      <div className="yq-head">{person ?? <Caption tone="bright">{nick}&apos;s year ahead</Caption>}</div>
      {err ? (
        <div className="yq-body f-in">
          <p className="hf-error" role="alert">{err}</p>
          <Btn block glyph="↻" onClick={() => { started.current = true; void go(); }}>Try again</Btn>
        </div>
      ) : <CosmicLoader kind="year" />}
    </div>
  );
}
