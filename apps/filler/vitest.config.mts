import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(root, "../..");
const mockRoot = path.resolve(repoRoot, "__mocks__");

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: [
      { find: /^@fillerLib\//, replacement: `${path.resolve(root, "lib")}/` },
      {
        find: /^@fillerI18n\/(.+)/,
        replacement: `${path.resolve(root, "i18n")}/$1`,
      },
      { find: /^@fillerI18n$/, replacement: path.resolve(root, "i18n") },
      {
        find: /^next\/server$/,
        replacement: path.resolve(mockRoot, "next/server.ts"),
      },
      {
        find: /^next\/image$/,
        replacement: path.resolve(mockRoot, "next/image.tsx"),
      },
      {
        find: /^next-auth\/lib\/env(?:\.js)?$/,
        replacement: path.resolve(mockRoot, "next-auth/lib/env.js"),
      },
      {
        find: /^__fixtures__\//,
        replacement: `${path.resolve(root, "__fixtures__")}/`,
      },
    ],
    dedupe: ["react", "react-dom"],
  },
  define: {
    "process.env.VITEST_BROWSER": JSON.stringify(
      process.env.VITEST_BROWSER || "false",
    ),
    "process.env.VITEST_WATCH": JSON.stringify(
      process.env.VITEST_WATCH || "false",
    ),
    "process.env.APP_ENV": JSON.stringify(process.env.APP_ENV || "test"),
    "process.env.DATABASE_URL": JSON.stringify("dummy_test_url"),
  },
  test: {
    globals: true,
    clearMocks: true,
    isolate: true,
    fileParallelism: true,
    environment: "node",
    server: {
      deps: {
        inline: ["next-auth", "next-i18next"],
      },
    },
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.test.+(ts|tsx|js|jsx)"],
    exclude: [
      "**/node_modules/**",
      "**/.next/**",
      "**/coverage/**",
      "**/*.browser.test.+(ts|tsx|js|jsx)",
    ],
  },
});
