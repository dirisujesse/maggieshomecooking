import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
    // The API runs in `wrangler pages dev` (see scripts/dev.mjs).
    proxy: { "/api": "http://localhost:8788" },
  },
  build: { assetsInlineLimit: 0 },
});
