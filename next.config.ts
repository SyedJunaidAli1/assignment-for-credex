import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components / PPR intentionally off: report and analysis routes
  // are dynamic (DB + Groq), and static landing pages don't need PPR.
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
