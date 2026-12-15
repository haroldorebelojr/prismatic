import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // anexos do cliente (desenhos, PDFs) de até 25 MB
    proxyClientMaxBodySize: "30mb",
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
