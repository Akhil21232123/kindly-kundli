"use client";
/** POST JSON and always come back with a plain-language outcome: never throws, never leaves a button spinning. */
export type Post<T> = { ok: true; status: number; data: T } | { ok: false; status: number; data: Record<string, unknown>; error: string };

export async function postJSON<T = Record<string, unknown>>(url: string, body: unknown, fallback = "Something went wrong. Try again."): Promise<Post<T>> {
  let r: Response;
  try {
    r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    return { ok: false, status: 0, data: {}, error: navigator.onLine === false ? "You're offline. Check your internet and try again." : "Couldn't reach us. Check your connection and try again." };
  }
  const data = (await r.json().catch(() => null)) as Record<string, unknown> | null;
  if (r.ok && data) return { ok: true, status: r.status, data: data as T };
  const msg = typeof data?.error === "string" ? data.error : null;
  const error = r.status === 429 ? "Too many tries in a minute. Wait a moment and try again."
    : r.status >= 500 && !msg ? "Our side hiccuped. Try again in a moment."
    : msg ?? fallback;
  return { ok: false, status: r.status, data: data ?? {}, error };
}
