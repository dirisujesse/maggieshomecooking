import adapter from "@sveltejs/adapter-cloudflare";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig({
  // Brand assets live in packages/brand, outside this app's folder.
  server: { port: 5174, strictPort: true, fs: { allow: ["../.."] } },
  plugins: [
    sveltekit({
      compilerOptions: {
        // Runes everywhere except in libraries. Can be removed in Svelte 6.
        runes: ({ filename }) => (filename.split(/[/\\]/).includes("node_modules") ? undefined : true),
      },
      // Local D1 and R2 data live next to the website's, so both apps see the same database.
      adapter: adapter({ persistState: { path: "../../.wrangler/state" } }),
    }),
  ],
});
