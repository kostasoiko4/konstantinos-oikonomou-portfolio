// Last step of `npm run build`: renders the English page (src/entry-server.tsx, built into dist-ssr/)
// and writes it inside <div id="root"> in dist/index.html. The browser then attaches to it (src/main.tsx).
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const serverBuild = path.join(root, "dist-ssr");
const page = path.join(root, "dist", "index.html");

const { render } = await import(pathToFileURL(path.join(serverBuild, "entry-server.js")).href);

const marker = '<div id="root"></div>';
const html = readFileSync(page, "utf8");
if (!html.includes(marker)) throw new Error(`prerender: ${marker} not found in dist/index.html`);

const body = render();
writeFileSync(page, html.replace(marker, `<div id="root">${body}</div>`));
rmSync(serverBuild, { recursive: true, force: true });

console.log(`prerender: wrote ${(body.length / 1024).toFixed(1)} kB of HTML into dist/index.html`);
