"use client";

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

  if (!d) return <div className="py-16 text-center text-cream/50">{msg ?? "Opening the codex..."}</div>;
  const owned = new Set(d.unlocks);
  const found = d.codex.filter((o) => o.text).length;
  const eq = d.player.equipped ?? {};

  return (
    <div className="space-y-5">
      <section className="card space-y-3 p-4">
        <h2 className="font-display text-lg font-extrabold">Your board identity</h2>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); save({ name }); }}>
          <input className="field" maxLength={16} placeholder="display name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Display name" />
          <button className="tap shrink-0 rounded-full border-[1.5px] border-gold-400 px-4 text-sm font-extrabold text-gold-400" type="submit">Save</button>
        </form>
        <label className="flex items-center gap-2 text-sm">
          <span className="w-24 text-cream/70">Sun sign</span>
          <select className="field" value={d.player.sign ?? ""} onChange={(e) => save({ sign: e.target.value === "" ? null : Number(e.target.value) })}>
            <option value="">Not set</option>
            {SIGNS.map(([n, em], i) => <option key={n} value={i}>{em} {n}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={d.player.hidden} onChange={(e) => save({ hidden: e.target.checked })} className="h-5 w-5 accent-[var(--gold-400)]" />
          Hide me from public leaderboards
        </label>
        {msg && <p className="text-xs text-haldi">{msg}</p>}
        <p className="text-[11px] text-cream/50">Nickname only. Your sign is cosmetic (trail colour, narrator, Zodiac Wars team) and never changes difficulty. Streak Freezes held: {d.player.freezes} (1 free every week, more from mission crates).</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-lg font-extrabold">Titles</h2>
        <div className="flex flex-wrap gap-2">
          {TITLES.map((t) => {
            const has = owned.has(t.id);
            return (
              <button key={t.id} type="button" disabled={!has} onClick={() => save({ equip: { title: t.id } })}
                className={`rounded-full px-3 py-1.5 text-xs font-bold ${eq.title === t.id ? "border-[1.5px] border-gold-400 bg-surface-3" : has ? "bg-surface-3" : "bg-surface-1 text-muted"}`}>
                {has ? t.name : `Locked: ${t.name}`} <span className="font-normal opacity-70">· {t.how}</span>
              </button>
            );
          })}
        </div>
      </section>

      {SLOTS.map(([slot, label]) => (
        <section key={slot} className="space-y-2">
          <h2 className="font-display text-lg font-extrabold">{label}</h2>
          <div className="grid grid-cols-2 gap-2">
            {COSMETICS.filter((c) => c.slot === slot).map((c) => {
              const has = owned.has(c.id) || isDefaultItem(c.id);
              const on = (eq[slot] ?? (isDefaultItem(c.id) ? c.id : "")) === c.id;
              return (
                <button key={c.id} type="button" disabled={!has || c.paid} onClick={() => save({ equip: { [slot]: c.id } })}
                  className={`card p-3 text-left text-sm ${on ? "ring-2 ring-haldi" : ""} ${!has || c.paid ? "opacity-50" : ""}`}>
                  <div className="font-bold">{has ? "" : "Locked: "}{c.name}</div>
                  <div className="text-[11px] text-cream/60">{c.paid ? "Coming soon" : on ? "Equipped" : c.how}</div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <p className="text-[11px] text-cream/50">Everything above is earned by playing. Paid cosmetics are coming later as direct purchases only: no loot boxes, no pay-to-win.</p>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-extrabold">Obituary Codex</h2>
          <span className="font-display text-lg font-extrabold text-haldi">{found}/{d.codex.length}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gradient-to-r from-haldi to-coral" style={{ width: `${(found / d.codex.length) * 100}%` }} /></div>
        <p className="text-[11px] text-cream/50">Odds per death: common 76%, rare 20%, legendary 4%. What hits you shapes which lines you can find.</p>
        <ol className="space-y-1.5">
          {d.codex.map((o) => (
            <li key={o.id} className={`rounded-2xl px-3 py-2 text-sm ${o.text ? "bg-white/8" : "bg-white/[0.03] text-cream/35"}`}>
              <span className={`mr-2 text-[10px] font-extrabold tracking-widest ${o.rarity === "legendary" ? "text-haldi" : o.rarity === "rare" ? "text-info-400" : "text-cream/50"}`}>
                #{o.id} {o.rarity.toUpperCase()}
              </span>
              {o.text ?? `??? (${o.kind === "any" ? "any death" : "killed by " + o.kind})`}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
