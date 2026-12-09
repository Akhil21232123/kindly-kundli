"use client";
import { useEffect } from "react";
import { track } from "../track";

export default function Viewed({ name, id, props }: { name: string; id: string; props?: object }) {
  useEffect(() => track(name, id, props), [name, id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
