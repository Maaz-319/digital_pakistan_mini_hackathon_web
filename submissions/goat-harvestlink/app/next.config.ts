import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { assertNoPublicSecrets, getPublicEnv } from "./src/lib/env";

const isDevelopment = process.env.NODE_ENV === "development";
const deploymentId = process.env.DEPLOYMENT_VERSION;

assertNoPublicSecrets(process.env);
// Stops a build that would fail later in someone's browser.
getPublicEnv();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  deploymentId,
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Otherwise the development terminal shows every action's arguments, passwords included.
  logging: { serverFunctions: false },
  // Files named page.dev.tsx, such as the component gallery, exist only in development.
  pageExtensions: isDevelopment ? ["dev.tsx", "tsx", "ts"] : ["tsx", "ts"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default createNextIntlPlugin()(nextConfig);
