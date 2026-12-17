import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "../..");
const require = createRequire(import.meta.url);

const sharedAliases = [
  { find: /^@root\/__fixtures__\//, replacement: `${repoRoot}/__fixtures__/` },
  { find: /^@root\/__utils__\//, replacement: `${repoRoot}/__utils__/` },
  { find: /^@root(?:\/|$)/, replacement: `${__dirname}/` },
  {
    find: /^@formBuilder\//,
    replacement: `${path.resolve(__dirname, "app/(gcforms)/[locale]/(form administration)/form-builder")}/`,
  },
  {
    find: /^@responses-pilot\//,
    replacement: `${path.resolve(
      __dirname,
      "app/(gcforms)/[locale]/(form administration)/form-builder/[id]/responses-pilot"
    )}/`,
  },
  { find: /^@lib\//, replacement: `${path.resolve(__dirname, "lib")}/` },
  { find: /^@testUtils$/, replacement: path.resolve(repoRoot, "__utils__/index.ts") },
  { find: /^__utils__\//, replacement: `${path.resolve(repoRoot, "__utils__")}/` },
  { find: /^@testFixtures\//, replacement: `${path.resolve(repoRoot, "__fixtures__")}/` },
  { find: /^__fixtures__\//, replacement: `${path.resolve(repoRoot, "__fixtures__")}/` },
  {
    find: /^(?:\.\.\/)+__fixtures__\//,
    replacement: `${path.resolve(repoRoot, "__fixtures__")}/`,
  },
  {
    find: /^(?:\.\.\/)+packages\/core\/src(?:\/|$)/,
    replacement: `${path.resolve(repoRoot, "packages/core/src")}/`,
  },
  {
    find: /^next\/server$/,
    replacement: path.resolve(repoRoot, "__mocks__/next/server.ts"),
  },
  {
    find: /^next\/navigation$/,
    replacement: path.resolve(repoRoot, "__mocks__/next/navigation.ts"),
  },
  {
    find: /^next\/image$/,
    replacement: path.resolve(repoRoot, "__mocks__/next/image.tsx"),
  },
  {
    find: /^next-auth\/react(?:\.js)?$/,
    replacement: path.resolve(repoRoot, "__mocks__/next-auth/react.ts"),
  },
  {
    find: /^next-auth\/lib\/env(?:\.js)?$/,
    replacement: path.resolve(repoRoot, "__mocks__/next-auth/lib/env.js"),
  },
  {
    find: /^server-only$/,
    replacement: path.resolve(repoRoot, "__mocks__/server-only.ts"),
  },
  {
    find: /^lodash\/debounce$/,
    replacement: path.resolve(repoRoot, "__mocks__/lodash/debounce.ts"),
  },
  {
    find: /^@testing-library\/jest-dom\/vitest$/,
    replacement: fileURLToPath(import.meta.resolve("@testing-library/jest-dom/vitest")),
  },
  {
    find: /^@gcforms\/database$/,
    replacement: fileURLToPath(import.meta.resolve("@gcforms/database")),
  },
  {
    find: /^@gcforms\/auth$/,
    replacement: path.resolve(repoRoot, "packages/auth/src/index.ts"),
  },
  {
    find: /^vitest-mock-extended$/,
    replacement: fileURLToPath(import.meta.resolve("vitest-mock-extended")),
  },
  { find: /^ioredis-mock$/, replacement: require.resolve("ioredis-mock") },
];

const sharedDefine = {
  "process.env.VITEST_BROWSER": JSON.stringify(process.env.VITEST_BROWSER || "false"),
  "process.env.VITEST_WATCH": JSON.stringify(process.env.VITEST_WATCH || "false"),
  "process.env.APP_ENV": JSON.stringify(process.env.APP_ENV || "test"),
  "process.env.DATABASE_URL": JSON.stringify("dummy_test_url"),
};

const sharedExclude = [
  "**/node_modules/**",
  "**/dist/**",
  "**/.next/**",
  "**/coverage/**",
  "tests/playwright/**",
  "tests/**/*.setup.ts",
  "playwright-report/**",
  "test-results/**",
  "packages/core/**",
];

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: sharedAliases,
    extensions: [".mjs", ".js", ".mts", ".ts", ".jsx", ".tsx", ".json"],
    // Ensure all workspace packages share the same React instance during tests
    dedupe: ["react", "react-dom"],
  },
  define: sharedDefine,
  css: { postcss: "./postcss.config.js" },
  optimizeDeps: {
    include: [
      "@testing-library/react",
      "react",
      "react-dom",
      "next/navigation",
      "@radix-ui/react-tooltip",
      "native-file-system-adapter",
      "usehooks-ts",
    ],
  },
  test: {
    globals: true,
    clearMocks: true,
    isolate: true,
    fileParallelism: true,
    projects:
      process.env.VITEST_BROWSER === "true"
        ? [
            {
              extends: true,
              test: {
                name: "browser",
                include: [
                  "tests/browser/**/*.browser.test.+(ts|tsx|js|jsx)",
                  "**/*.browser.test.+(ts|tsx|js|jsx)",
                ],
                exclude: sharedExclude,
                browser: {
                  enabled: true,
                  provider: playwright({ launchOptions: { slowMo: 250 } }),
                  instances: [{ browser: "chromium" }],
                  headless: process.env.CI === "true",
                  viewport: { width: 768, height: 1024 },
                },
                setupFiles: ["./tests/browser/setup.ts"],
              },
            },
          ]
        : [
            {
              extends: true,
              test: {
                name: "vitest",
                environment: "node",
                server: {
                  deps: {
                    inline: ["next-auth", "next-i18next"],
                  },
                },
                include: [
                  "__vitests__/**/*.test.ts",
                  "lib/vitests/**/*.test.ts",
                  "**/*.test.+(ts|tsx|js|jsx)",
                ],
                exclude: [...sharedExclude, "**/*.browser.test.+(ts|tsx|js|jsx)"],
                setupFiles: [
                  path.resolve(__dirname, "vitest.setup.ts"),
                  path.resolve(__dirname, "../../__utils__/vitest.setup.ts"),
                  path.resolve(__dirname, "../../__utils__/prismaConnector.ts"),
                ],
              },
            },
          ],
  },
});
