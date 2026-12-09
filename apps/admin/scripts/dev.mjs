// Runs the dashboard locally: Vite for the app, `wrangler pages dev` for the API (Pages Functions + local D1).
// Open http://localhost:5174. Cloudflare Access is skipped because ENVIRONMENT=development.
import { spawn } from "node:child_process";

const run = (cmd, args) => spawn(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });

const api = run("npx", [
  "wrangler", "pages", "dev",
  "--port", "8788",
  "--persist-to", "../../.wrangler/state",
  "--binding", "ENVIRONMENT=development",
  "--binding", "SITE_URL=http://localhost:4321",
]);
const app = run("npx", ["vite"]);

for (const child of [api, app]) child.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { api.kill(signal); app.kill(signal); });
