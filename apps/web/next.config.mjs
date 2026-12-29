import { availableParallelism } from "node:os";

// Next 14 otherwise gives almost every logical core its own page worker.
// Respect smaller runner allocations and leave a core for the parent build.
const cores = Math.min(availableParallelism(), Number(process.env.CIRCLE_NODE_TOTAL) || Infinity);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    cpus: Math.max(1, Math.min(4, Math.floor(cores) - 1)),
    serverActions: { allowedOrigins: ["localhost:3000"] },
  },
  transpilePackages: ["@jobcopilot/db", "@jobcopilot/shared", "@jobcopilot/prompts"],
  // Conservative static headers. No script-src CSP: it needs per-request nonces.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
