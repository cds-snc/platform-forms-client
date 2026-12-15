import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    formik: "src/adapters/formik.tsx",
  },
  format: ["cjs", "esm"],
  dts: true,
  clean: true,
});
