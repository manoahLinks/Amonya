import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vote counts are live data, so pages render on every request instead of
  // using the Cache Components model.
  cacheComponents: false,
  serverExternalPackages: ["sharp"],
  experimental: {
    // Contestant photo uploads go through a Server Action.
    serverActions: { bodySizeLimit: "12mb" },
  },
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
