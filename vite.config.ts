import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

// Build date, exposed to index.html (structured data) and used for the sitemap.
const buildDate = new Date().toISOString().slice(0, 10);
process.env.VITE_BUILD_DATE = buildDate;

// Fingerprints of the CVs (English and Greek), appended to their download links (src/lib/site.ts)
// so a replaced CV gets a new URL.
const fingerprint = (file: string) => {
  const fullPath = path.resolve(__dirname, "public", file);
  return existsSync(fullPath) ? createHash("sha256").update(readFileSync(fullPath)).digest("hex").slice(0, 10) : buildDate;
};
process.env.VITE_CV_VERSION = fingerprint("Konstantinos-Oikonomou-CV.pdf");
process.env.VITE_CV_EL_VERSION = fingerprint("Konstantinos-Oikonomou-CV-el.pdf");

/** Generates robots.txt and sitemap.xml for the configured site address at build time. */
const seoFiles = (siteUrl: string): Plugin => ({
  name: "seo-files",
  apply: (_config, { isSsrBuild }) => !isSsrBuild,
  generateBundle() {
    const pages = [`${siteUrl}/`, `${siteUrl}/?lang=el`];
    const alternates = [
      `<xhtml:link rel="alternate" hreflang="en" href="${siteUrl}/"/>`,
      `<xhtml:link rel="alternate" hreflang="el" href="${siteUrl}/?lang=el"/>`,
      `<xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl}/"/>`,
    ]
      .map((line) => `    ${line}`)
      .join("\n");

    const sitemap = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`,
      ...pages.map((loc) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${buildDate}</lastmod>\n${alternates}\n  </url>`),
      `</urlset>`,
      ``,
    ].join("\n");

    const robots = [`User-agent: *`, `Allow: /`, ``, `Sitemap: ${siteUrl}/sitemap.xml`, ``].join("\n");

    this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap });
    this.emitFile({ type: "asset", fileName: "robots.txt", source: robots });
  },
});

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  // Host name alone (e.g. "oikonomou-portfolio.web.app"): the last-resort site name in the WebSite structured data.
  process.env.VITE_SITE_HOST = new URL(env.VITE_SITE_URL).host;
  return {
    plugins: [react(), seoFiles(env.VITE_SITE_URL)],
    // The pre-render build (src/entry-server.tsx) runs in Node, which can't import react-helmet-async's
    // CommonJS build by name, so bundle it in.
    ssr: { noExternal: ["react-helmet-async"] },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
