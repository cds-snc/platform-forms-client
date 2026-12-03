import type { NextConfig } from "next";
import { allowedOrigin } from "./lib/origin";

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
  output: process.env.NEXT_OUTPUT_STANDALONE === "true" ? "standalone" : undefined,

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
      {
        source: "/:locale/id/:id",
        has: [{ type: "query", key: "frameSizing", value: "content-height" }],
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
    ];
  },

  async redirects() {
    return [
      {
        source: "/:locale/form-builder/support",
        destination: "/:locale/support",
        permanent: true,
      },
      {
        source: "/:locale/form-builder/support/contactus",
        destination: "/:locale/contact",
        permanent: true,
      },
      {
        source: "/:locale/form-builder/edit",
        destination: "/:locale/form-builder/0000/edit",
        permanent: true,
      },
    ];
  },
  serverExternalPackages: ["@aws-sdk/lib-dynamodb", "pino", "@opentelemetry/sdk-node", "recheck"],
  experimental: {
    agentUpgrade: "latest",
    serverActions: {
      // Note: this matches values in constants.ts
      bodySizeLimit: "10mb",
      allowedOrigins: allowedOrigin ? [allowedOrigin] : [],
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
