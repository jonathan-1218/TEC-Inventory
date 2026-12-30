import type { NextConfig } from "next"

// Defense-in-depth response headers on every route. frame-ancestors 'none' stops clickjacking of the
// state-changing admin pages; the rest are cheap hardening. A full script/style CSP is intentionally
// omitted for now — it needs per-request nonces to coexist with Next's inline runtime and would risk
// breaking the app; the frame-ancestors CSP below is the safe subset. (ponytail: revisit if we add a nonce.)
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
]

// The inventory app is served from its own subdomain; the club homepage stays on the apex domain. Both are this one
// deployment, told apart by the Host header. On any other host (localhost, Vercel previews) none of these rules
// match and everything is reachable by path, as before.
const SITE_HOST = "(?:www\\.)?theelectronicsclub\\.in"
const APP_HOST = "dashboard.theelectronicsclub.in"
const APP_ORIGIN = `https://${APP_HOST}`
// Every top-level route of the app and the team portal.
const APP_ROUTES = ["dashboard", "accounts", "admin", "inventory", "issuances", "members", "projects", "search", "tasks", "teams", "team", "login", "reset", "signup", "my", "student", "trail"]
const onSite = [{ type: "host" as const, value: SITE_HOST }]
// dashboard.localhost resolves to this machine in browsers, so the subdomain routing can be tried in `next dev`.
const onApp = [{ type: "host" as const, value: "dashboard\\.(?:theelectronicsclub\\.in|localhost)" }]

const nextConfig: NextConfig = {
  // Hides the round "N" dev-tools badge that floats bottom-left in `next dev` (it never exists in production).
  devIndicators: false,
  // `next dev` prints every server action with its arguments, which would put login passwords in the terminal.
  logging: { serverFunctions: false },
  allowedDevOrigins: ["dashboard.localhost"],
  // Pin the project root so a stray lockfile in a parent folder isn't picked up.
  turbopack: { root: __dirname },
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // Homepage media (hero video, gallery photos): browsers keep it for a month instead of re-checking it on every
      // visit. ponytail: so give a replaced file a new name (hero-v2.mp4 → hero-v3.mp4), or visitors keep the old one.
      { source: "/site/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
    ]
  },
  // One login page for everyone; keep the old addresses working.
  async redirects() {
    return [
      // Apex domain: app addresses move to the subdomain (login cookies are per-host, so the app must live on one).
      { source: "/dashboard", has: onSite, destination: APP_ORIGIN, permanent: false },
      ...APP_ROUTES.map((r) => ({ source: `/${r}/:path*`, has: onSite, destination: `${APP_ORIGIN}/${r}/:path*`, permanent: false })),
      // Subdomain: the dashboard is the front page, served at "/" by the rewrite below, so "/dashboard" folds into it.
      // (The nav highlighting and the intro treat "/" there as the dashboard.)
      { source: "/dashboard", has: onApp, destination: "/", permanent: false },
      { source: "/student/login", destination: "/login", permanent: false },
      { source: "/team/login", destination: "/login", permanent: false },
      { source: "/my", destination: "/team", permanent: false },
    ]
  },
  // The /chart-kit showcase is dev-only. Its page-level notFound() streams as a soft 404 (HTTP 200) under
  // app/loading.tsx, so send it to an unmatched path in production for a real 404.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", has: onApp, destination: "/dashboard" },
        ...(process.env.NODE_ENV === "production" ? [{ source: "/chart-kit", destination: "/_dev-only" }] : []),
      ],
    }
  },
}

export default nextConfig
