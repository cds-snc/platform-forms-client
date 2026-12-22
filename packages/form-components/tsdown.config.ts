import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    react: "src/adapters/react-form.ts",
    server: "src/server.ts",
  },
  format: ["cjs", "esm"],
  dts: true,
  clean: true,
});
