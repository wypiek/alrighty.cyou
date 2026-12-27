import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // Read at request time by the share image, so tell the bundler to keep them.
  outputFileTracingIncludes: { "/[handle]/opengraph-image": ["./node_modules/@fontsource/rubik/files/rubik-*-700-normal.woff"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default config;
