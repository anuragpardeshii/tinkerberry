// Evaluated by Vercel at deployment time. BACKEND_URL is a routing setting,
// not a VITE_* client variable and never contains database credentials.
const rawBackend = process.env.BACKEND_URL;
if (!rawBackend) {
  throw new Error(
    "Set BACKEND_URL to the HTTPS origin of your Render service before deploying.",
  );
}
const backend = new URL(rawBackend);
if (
  backend.protocol !== "https:" ||
  backend.username ||
  backend.password ||
  backend.search ||
  backend.hash ||
  backend.pathname !== "/"
) {
  throw new Error(
    "BACKEND_URL must be an HTTPS origin only, such as https://your-api.onrender.com.",
  );
}

export const config = {
  framework: "vite",
  installCommand: "npm ci",
  buildCommand: "npm run build",
  outputDirectory: "dist",
  rewrites: [
    { source: "/api/:path*", destination: `${backend.origin}/api/:path*` },
    {
      source: "/uploads/:path*",
      destination: `${backend.origin}/uploads/:path*`,
    },
    {
      source: "/((?!api(?:/|$)|uploads(?:/|$)|assets/|art/|fonts/).*)",
      destination: "/index.html",
    },
  ],
  headers: [
    ...["/api/:path*", "/uploads/:path*"].map((source) => ({
      source,
      headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "CDN-Cache-Control", value: "no-store" },
        { key: "Vercel-CDN-Cache-Control", value: "no-store" },
        { key: "x-vercel-enable-rewrite-caching", value: "0" },
      ],
    })),
    {
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "no-referrer" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=()",
        },
        {
          key: "Content-Security-Policy",
          value:
            "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
        },
      ],
    },
  ],
};
