import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The dev server and a production build share the container's /app volume,
  // so a build run while `next dev` is up overwrites .next underneath it and
  // the dev server then fails with "Cannot find module './NNN.js'". Setting
  // NEXT_DIST_DIR gives the verification build its own output directory, so
  // the two never collide.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
