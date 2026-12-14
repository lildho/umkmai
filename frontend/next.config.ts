import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL?.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The dev server and a production build share the container's /app volume,
  // so a build run while `next dev` is up overwrites .next underneath it and
  // the dev server then fails with "Cannot find module './NNN.js'". Setting
  // NEXT_DIST_DIR gives the verification build its own output directory, so
  // the two never collide.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // When BACKEND_URL is set (e.g. on Vercel), default client API calls to the
  // same origin ("") so Next.js rewrites proxy /api/* and the httpOnly
  // SameSite=lax session cookie works across separate frontend/backend hosts.
  env: {
    NEXT_PUBLIC_API_URL:
      process.env.NEXT_PUBLIC_API_URL ?? (backendUrl ? "" : "http://localhost:8000"),
  },
  async rewrites() {
    if (!backendUrl) {
      return [];
    }
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
