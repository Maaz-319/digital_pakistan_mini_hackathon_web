import type { NextConfig } from "next";
const csp = ["default-src 'self'", "img-src 'self' data: blob: https://tiles.openfreemap.org", "style-src 'self' 'unsafe-inline'", `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`, "connect-src 'self' https://tiles.openfreemap.org", "worker-src 'self' blob:", "child-src blob:", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'"].join("; ");
const config: NextConfig = {
  reactStrictMode: true,
  outputFileTracingExcludes: { "*": ["./data/**", "./.taste-skill/**"] }, // runtime data is never part of the build
  serverExternalPackages: ["sharp", "@whiskeysockets/baileys", "pino", "qrcode"],
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "Content-Security-Policy", value: csp }, { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" }] }];
  },
};
export default config;
