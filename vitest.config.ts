import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const sharedAliases = {
  "@root": path.resolve(__dirname),
  "@formBuilder": path.resolve(
    __dirname,
    "app/(gcforms)/[locale]/(form administration)/form-builder"
  ),
  "@responses-pilot": path.resolve(
    __dirname,
    "app/(gcforms)/[locale]/(form administration)/form-builder/[id]/responses-pilot"
  ),
  "next/server": path.resolve(__dirname, "./__mocks__/next/server.ts"),
  "next/image": path.resolve(__dirname, "./__mocks__/next/image.tsx"),
  "next-auth/lib/env": path.resolve(__dirname, "./__mocks__/next-auth/lib/env.js"),
  "@lib": path.resolve(__dirname, "./lib"),
  "@gcforms/core": path.resolve(__dirname, "./packages/core/src/index.ts"),
  "@gcforms/types": path.resolve(__dirname, "./packages/types/src/index.ts"),
  "@gcforms/form-components/formik": path.resolve(
    __dirname,
    "./packages/form-components/src/adapters/formik.tsx"
  ),
  "@gcforms/form-components/server": path.resolve(
    __dirname,
    "./packages/form-components/src/server.ts"
  ),
  "@gcforms/form-components": path.resolve(__dirname, "./packages/form-components/src/index.ts"),
};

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
                include: [
                  "__vitests__/**/*.test.ts",
                  "lib/vitests/**/*.test.ts",
                  "**/*.test.+(ts|tsx|js|jsx)",
                ],
                exclude: [...sharedExclude, "**/*.browser.test.+(ts|tsx|js|jsx)"],
                setupFiles: ["./__utils__/vitest.setup.ts", "./__utils__/prismaConnector.ts"],
              },
            },
          ],
  },
});
