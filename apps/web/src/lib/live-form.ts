"use client";
import { useEffect, useRef } from "react";

/**
 * Forms that show a full-screen loader and then navigate. Next keeps visited pages alive in memory (hidden), so on
 * Back the form would come back with its loader still up and the page locked (QA L1). Effects re-run when a kept
 * page is shown again, so `onShow` resets the busy state there; `alive` is false while the page is hidden or gone,
 * so a request that finishes after the person pressed Back doesn't drag them forward anyway (QA L6).
 */
export function useLiveForm(onShow: () => void) {
  const alive = useRef(true);
  const show = useRef(onShow); show.current = onShow;
  useEffect(() => {
    alive.current = true;
    show.current();
    return () => { alive.current = false; };
  }, []);
  return alive;
}
