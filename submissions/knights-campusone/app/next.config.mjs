import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";
export default (phase) => ({
  ...(phase === PHASE_DEVELOPMENT_SERVER
    ? {
        async rewrites() {
          return [
            {
              source: "/api/:path*",
              destination:
                (process.env.CAMPUS_DEV_API || "http://127.0.0.1:8000") +
                "/api/:path*",
            },
          ];
        },
      }
    : { output: "export" }),
  devIndicators: false,
  images: { unoptimized: true },
  experimental: { cpus: 2 },
});
