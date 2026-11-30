import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // GitHub Pages: everything is prerendered into `out/`, filtering runs in the
  // browser against one static index. No server runtime, no API surface.
  output: "export",
  images: { unoptimized: true },
  // Eight concurrent export workers at the default eight pages each oversubscribe
  // an 8-core laptop and trip Next's 60-second page timeout under ordinary load.
  experimental: { staticGenerationMaxConcurrency: 2, staticGenerationRetryCount: 1 },
  trailingSlash: true,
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
