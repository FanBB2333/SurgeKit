import { defineConfig } from "vite";

// Base path is set via BASE_PATH so deployment can override (e.g. /SurgeKit/ on GH Pages).
export default defineConfig({
  root: __dirname,
  base: process.env.BASE_PATH ?? "/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsDir: "assets",
  },
  server: {
    port: 1430,
  },
});
