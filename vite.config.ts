import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
// Kept in pwa/ (not build/) so the folder survives tooling that treats build/ as disposable output.
import { offlineServiceWorker } from "./pwa/sw-plugin";

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineServiceWorker()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { host: "0.0.0.0", port: 8080 },
  preview: { host: "0.0.0.0", port: 4173 },
  build: { outDir: "dist", sourcemap: false },
});
