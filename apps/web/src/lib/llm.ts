import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/** Optional flavour pass. The model only rewrites a verdict from facts we computed.
 *  Returns null (fall back to template) if no key, slow, or anything looks off. */
export async function polishVerdict(facts: { a: string; b: string; mode: string; score36: number; band: string; template: string }) {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  // Privacy: the model never sees nicknames; they're swapped back in after.
  const swap = (t: string, from: [string, string], to: [string, string]) => t.split(from[0]).join(to[0]).split(from[1]).join(to[1]);
  const names: [string, string] = [facts.a, facts.b], anon: [string, string] = ["Person A", "Person B"];
  facts = { ...facts, a: anon[0], b: anon[1], template: swap(facts.template, names, anon) };
  try {
    const client = new Anthropic();
    const msg = await client.messages.create(
      {
        model: process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5",
        max_tokens: 120,
        system:
          "You write one funny, warm verdict (max 2 short sentences, Indian Gen Z tone, light Hinglish ok) for an entertainment astrology app. " +
          "Use ONLY the facts given. Never invent planets or scores. No caste, religion, body, appearance, health, money or marriage-outcome claims. No slurs. Output the verdict text only.",
        messages: [{ role: "user", content: JSON.stringify(facts) }],
      },
      { timeout: 6000 },
    );
    const text = msg.content.map((c) => ("text" in c ? c.text : "")).join("").trim();
    return text && text.length < 280 ? swap(text, anon, names) : null;
  } catch (e) {
    console.error("llm polish failed", e);
    return null;
  }
}
