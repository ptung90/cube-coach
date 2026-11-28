import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  base: "./",
  server: { host: true },
  build: {
    target: "es2022",
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        spike: resolve(import.meta.dirname, "spike.html"),
      },
    },
  },
  worker: { format: "es" },
  optimizeDeps: { exclude: ["cubing"] },
  test: { globals: true, environment: "node", include: ["tests/**/*.test.ts"] },
});
