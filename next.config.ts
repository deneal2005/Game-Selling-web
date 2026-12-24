import type { NextConfig } from "next";

// Razorpay checkout loads its own script, frames and API calls.
const razorpay = "https://*.razorpay.com";
const dev = process.env.NODE_ENV === "development";
const csp = [
  "default-src 'self'",
  // shortcut: 'unsafe-inline' because Next streams inline scripts, move to nonces in proxy.ts if user HTML is ever rendered
  `script-src 'self' 'unsafe-inline' ${razorpay}${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${razorpay}`,
  "font-src 'self'",
  `connect-src 'self' ${razorpay}${dev ? " ws:" : ""}`,
  `frame-src ${razorpay}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  basePath: process.env.PREVIEW_PATH,
  env: { BASE: process.env.PREVIEW_PATH ?? "" },
  // A static host has no image resizer, so the preview ships the files as they are.
  images: { localPatterns: [{ pathname: "/img/**" }, { pathname: "/art/**" }], formats: ["image/avif", "image/webp"], unoptimized: !!process.env.PREVIEW_PATH },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
