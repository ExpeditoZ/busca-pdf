/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// O site é publicado em https://expeditoz.github.io/busca-pdf/
export default defineConfig({
  base: "/busca-pdf/",
  plugins: [react()],
  worker: { format: "es" },
  // O modelo de IA e o PDF.js são grandes por natureza; são carregados uma vez e ficam em cache.
  build: { chunkSizeWarningLimit: 1500 },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
