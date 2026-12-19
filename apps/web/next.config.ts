import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  poweredByHeader: false,
  // Security headers (CSP-lite). No script-src/connect-src allowlist on purpose: Razorpay checkout.js loads its own
  // iframes/scripts and Supabase auth needs its own origin; frame-ancestors only limits who may frame US.
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      ],
    }];
  },
  // v4 scope (owner, 14 Dec): only Cosmic ID, Your 2027, Match and Daily Kalesh are live. Parked features keep their
  // code and tables but their pages redirect home; nothing links to them.
  async redirects() {
    const parked = ["/orbit", "/quest", "/leaderboard", "/roast", "/decode", "/squad"];
    // internal pages (sky lab, styleguide) stay on previews only
    const internal = process.env.VERCEL_ENV === "production" ? ["/lab", "/styleguide"] : [];
    return [
      ...[...parked, ...internal].flatMap((p) => [
        { source: p, destination: "/", permanent: false },
        { source: `${p}/:path*`, destination: "/", permanent: false },
      ]),
      // the redesign spec's route names (owner, 17 Dec) → the real flows (/chart is a page: it depends on the visitor)
      { source: "/match", destination: "/check", permanent: false },
      // year-agnostic copy (owner, 19 Dec): the forecast moved from /2027 to /forecast; old links and shares keep working
      { source: "/2027", destination: "/forecast", permanent: true },
      { source: "/2027/:path*", destination: "/forecast/:path*", permanent: true },
      { source: "/auth", destination: "/me", permanent: false },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
