"use client";
import type { ReactNode } from "react";
import { Btn } from "@/components/film";
import { OPEN_FORM_EVENT } from "./events";

const open = () => window.dispatchEvent(new Event(OPEN_FORM_EVENT));

/** "Rewind my sky" from anywhere on the landing. With `className` + children it is a plain row button (the price list). */
export function OpenFormButton({ className, children }: { className?: string; children?: ReactNode }) {
  if (className) return <button type="button" className={className} onClick={open}>{children}</button>;
  return <Btn glyph="↺" onClick={open}>Make my kundli</Btn>;
}
