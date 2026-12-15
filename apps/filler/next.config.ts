import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  deploymentId: process.env.NEXT_DEPLOYMENT_ID ?? "local",
  reactCompiler: {
    compilationMode: "annotation",
  },
  cacheComponents: true,
  partialPrefetching: false,
  sassOptions: {
    includePaths: ["./styles"],
  },
  poweredByHeader: false,
  output:
    process.env.NEXT_OUTPUT_STANDALONE === "true" ? "standalone" : undefined,

  async headers() {
    return [
      {
        // Apply these headers to all routes in your application.
        source: "/:path*",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
        ],
      },
    ];
  },

  serverExternalPackages: [
    "@aws-sdk/lib-dynamodb",
    "pino",
    "@opentelemetry/sdk-node",
    "recheck",
  ],
  experimental: {
    agentUpgrade: "latest",
    globalNotFound: true,
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  typedRoutes: true,
  turbopack: {
    rules: {
      "*.md": {
        loaders: ["raw-loader"],
        as: "*.js",
      },
    },
  },
};

export default nextConfig;
