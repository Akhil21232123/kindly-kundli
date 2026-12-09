/** Feature routes shown in the header menu and the landing grid. Prices mirror lib/products.ts (display only). */
export const FEATURES = [
  { href: "/orbit", emoji: "🪐", title: "Last Orbit", blurb: "Tap. Don't die. Daily Doomsday + Zodiac Wars.", tag: "New game" },
  { href: "/#check", emoji: "💞", title: "Compatibility", blurb: "Your kundli × theirs. Free peek, ₹49 full report.", tag: "Free peek" },
  { href: "/roast", emoji: "🔥", title: "Rashi Roast", blurb: "Get roasted by your own chart. Then roast a friend.", tag: "₹29 pack" },
  { href: "/decode", emoji: "🧯", title: "Kalesh Decoder", blurb: "Why are they like this today? The planets explain.", tag: "₹29" },
  { href: "/squad", emoji: "👯", title: "Squad Report", blurb: "3 to 6 friends. Find the glue and the drama starter.", tag: "₹99+" },
  { href: "/daily", emoji: "🌙", title: "Daily Kalesh", blurb: "Free daily forecast for your moon sign.", tag: "Free" },
  { href: "/quest", emoji: "🎮", title: "Kalesh Quest", blurb: "60-second daily game. Your chart tilts the odds.", tag: "Free" },
] as const;
