"use client";
import { Btn } from "@/components/film";
import { OPEN_FORM_EVENT } from "./events";

export function OpenFormButton() {
  return <Btn glyph="↺" onClick={() => window.dispatchEvent(new Event(OPEN_FORM_EVENT))}>Rewind my sky</Btn>;
}
