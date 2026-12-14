"use client";
import "@/components/extras/extras.css";
import { Button } from "@/components/ds";

import { useEffect, useState } from "react";
import { COSMETICS, SIGNS, TITLES, isDefaultItem, type Slot } from "@/lib/orbit/content";

type Obit = { id: number; rarity: string; kind: string; text: string | null };
type Player = { name: string | null; sign: number | null; hidden: boolean; equipped: Record<string, string>; freezes: number };
type Data = { codex: Obit[]; unlocks: string[]; life: Record<string, number>; player: Player };

const SLOTS: [Slot, string][] = [["hat", "Hats"], ["trail", "Trails"], ["skin", "Planet skins"]];

export default function Codex() {
  const [d, setD] = useState<Data | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [name, setName] = useState("");
  const load = () => fetch("/api/orbit/codex", { cache: "no-store" }).then((r) => r.json()).then((x: Data) => { setD(x); setName(x.player.name ?? ""); });
  useEffect(() => { load().catch(() => setMsg("Couldn't load. Refresh?")); }, []);

  async function save(body: object) {
    setMsg(null);
    const r = await fetch("/api/orbit/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(j.error ?? "Couldn't save."); return; }
    setMsg("Saved.");
    await load();
  }

  if (!d) return <p className="x-mono py-16 text-center text-[13px]">› {msg ?? "OPENING THE CODEX"} <span className="cl-blink" aria-hidden>■</span></p>;
  const owned = new Set(d.unlocks);
  const found = d.codex.filter((o) => o.text).length;
  const eq = d.player.equipped ?? {};

  return (
    <div className="space-y-10">
      <section className="x-panel">
        <div className="x-panel__head"><span>Board identity</span><span>Freezes {d.player.freezes}</span></div>
        <div className="x-panel__body !space-y-4">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); save({ name }); }}>
            <input className="field" maxLength={16} placeholder="display name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Display name" />
            <Button type="submit" variant="secondary" size="S">Save</Button>
          </form>
          <label className="flex items-center gap-3">
            <span className="x-label w-24 shrink-0">Sun sign</span>
            <select className="field" value={d.player.sign ?? ""} onChange={(e) => save({ sign: e.target.value === "" ? null : Number(e.target.value) })}>
              <option value="">Not set</option>
              {SIGNS.map(([n], i) => <option key={n} value={i}>{n}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-3 text-[15px]">
            <input type="checkbox" checked={d.player.hidden} onChange={(e) => save({ hidden: e.target.checked })} className="h-5 w-5 accent-[var(--ink)]" />
            Hide me from public leaderboards
          </label>
          {msg && <p className="x-micro" style={{ color: "var(--ink)" }}>{msg}</p>}
          <p className="x-notice">Nickname only. Your sign is cosmetic (trail, narrator, Zodiac Wars team) and never changes difficulty. 1 free Streak Freeze every week, more from mission crates.</p>
        </div>
      </section>

      <table className="x-table">
        <caption>TAB. 01 — Titles</caption>
        <thead><tr><th>Title</th><th className="max-[430px]:hidden">How</th><th className="num">State</th></tr></thead>
        <tbody>
          {TITLES.map((t) => {
            const has = owned.has(t.id), on = eq.title === t.id;
            return (
              <tr key={t.id}>
                <td className={has ? "" : "x-muted"}>{t.name}</td>
                <td className="x-muted max-[430px]:hidden">{t.how}</td>
                <td className="num">{on ? <b>EQUIPPED</b> : has ? <button type="button" className="x-link" onClick={() => save({ equip: { title: t.id } })}>EQUIP</button> : <span className="x-muted">LOCKED</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {SLOTS.map(([slot, label], k) => (
        <table key={slot} className="x-table">
          <caption>TAB. 0{k + 2} — {label}</caption>
          <thead><tr><th>Item</th><th className="max-[430px]:hidden">How</th><th className="num">State</th></tr></thead>
          <tbody>
            {COSMETICS.filter((c) => c.slot === slot).map((c) => {
              const has = owned.has(c.id) || isDefaultItem(c.id);
              const on = (eq[slot] ?? (isDefaultItem(c.id) ? c.id : "")) === c.id;
              return (
                <tr key={c.id}>
                  <td className={has && !c.paid ? "" : "x-muted"}>{c.name}</td>
                  <td className="x-muted max-[430px]:hidden">{c.paid ? "Coming soon" : c.how}</td>
                  <td className="num">{on ? <b>EQUIPPED</b> : has && !c.paid ? <button type="button" className="x-link" onClick={() => save({ equip: { [slot]: c.id } })}>EQUIP</button> : <span className="x-muted">{c.paid ? "SOON" : "LOCKED"}</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ))}
      <p className="x-notice">Everything above is earned by playing. Paid cosmetics are coming later as direct purchases only: no loot boxes, no pay-to-win.</p>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="x-h3">Obituary codex</h2>
          <span className="x-mono text-[20px]">{found}/{d.codex.length}</span>
        </div>
        <span className="x-bar"><i style={{ width: `${(found / d.codex.length) * 100}%` }} /></span>
        <p className="x-notice">Odds per death: common 76%, rare 20%, legendary 4%. What hits you shapes which lines you can find.</p>
        <table className="x-table">
          <tbody>
            {d.codex.map((o) => (
              <tr key={o.id}>
                <td className="x-muted" style={{ width: 56 }}>{String(o.id).padStart(2, "0")}</td>
                <td className="txt">{o.text ? <>&ldquo;{o.text}&rdquo;</> : <span className="x-muted">??? ({o.kind === "any" ? "any death" : "killed by " + o.kind})</span>}</td>
                <td className="num" style={o.rarity === "legendary" ? { color: "var(--signal-ink)" } : undefined}>{o.rarity.toUpperCase()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
