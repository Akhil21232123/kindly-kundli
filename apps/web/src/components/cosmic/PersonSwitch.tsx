"use client";
/**
 * "Whose is this?" chip: the person's name + "change". Opens a sheet with every sky this person made (one tap) and
 * "Someone new". Links are worked out on the server (PersonItem.href), so this stays dumb and reusable.
 */
import Link from "next/link";
import { useState } from "react";
import { BottomSheet } from "@/components/ds/BottomSheet";

export type PersonItem = { id: string; nick: string; sub: string; href: string };

export function PersonList({ items, current, newHref, newLabel = "Someone new", onPick }: { items: PersonItem[]; current?: string; newHref: string; newLabel?: string; onPick?: () => void }) {
  return (
    <div className="ps-list">
      {items.map((p) => (
        <Link key={p.id} href={p.href} className="ps-row" aria-current={p.id === current || undefined} onClick={onPick}>
          <b>{p.nick}</b><span>{p.id === current ? "Showing now" : p.sub}</span>
        </Link>
      ))}
      <Link href={newHref} className="ps-row" onClick={onPick}><b>+ {newLabel}</b><span>Enter birth details</span></Link>
    </div>
  );
}

export function PersonSwitch({ label, current, items, newHref, title = "Whose is it?" }: { label: string; current: string; items: PersonItem[]; newHref: string; title?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="ps-chip" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <b>{label}</b><span>change</span>
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={title} maxHeight="75svh" className="ps-sheet">
        <PersonList items={items} current={current} newHref={newHref} onPick={() => setOpen(false)} />
      </BottomSheet>
    </>
  );
}
