import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { cleanCopy } from "./safety";

/** Optional flavour pass for roast lines, modelled on lib/llm.ts. The model only rewrites
 *  template lines built from computed facts. Returns null (use templates) if no key, slow,
 *  wrong shape, or any line fails the moderation filter. */
export async function polishRoastLines(facts: { sun: string; moon_rashi: string; nakshatra: string; lagna: string | null; intensity: string; lines: string[] }) {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  try {
    const client = new Anthropic();
    const msg = await client.messages.create(
      {
        model: process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5",
        max_tokens: 400,
        system:
          "You punch up roast lines for an entertainment astrology app for Indian Gen Z (light Hinglish ok). " +
          "Rewrite each given line to be funnier at the given intensity (mild = gentle, spicy = cheeky but never cruel). " +
          "Keep the same meaning and the same sign/planet references. Use ONLY the facts given; never invent placements. " +
          "Never mention caste, religion, body, appearance, health, money, marriage outcomes or self-harm. No slurs, no swearing. " +
          "Each line max 140 characters. Output a JSON array of strings, same length and order as the input lines, nothing else.",
        messages: [{ role: "user", content: JSON.stringify(facts) }],
      },
      { timeout: 7000 },
    );
    const text = msg.content.map((c) => ("text" in c ? c.text : "")).join("").trim();
    const arr = JSON.parse(text.slice(text.indexOf("["), text.lastIndexOf("]") + 1)) as unknown;
    if (!Array.isArray(arr) || arr.length !== facts.lines.length) return null;
    if (!arr.every((l) => typeof l === "string" && l.length > 5 && l.length <= 160 && cleanCopy(l))) return null;
    return arr as string[];
  } catch (e) {
    console.error("roast llm polish failed", e);
    return null;
  }
}
