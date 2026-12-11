// The static website (site/), with woodland scenes and interactive Moko.
//
//   npm run site:dev     → http://localhost:5180/site/
//   npm run site:build   → site-dist/ (index.html at its root, relative links)
//
// demo.html (the island in demo mode) is built alongside when it exists, so the
// page's "Try it" frame can load it. Moko's sounds go next to both (sounds/):
// the page's Moko and the demo's island play them once the visitor turns the
// sound on. Nothing here touches the app's own build (vite.config.ts), and no Tauri.

import { defineConfig, type Plugin } from "vite";
import { copyFileSync, createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { downloadBase, versionDownloadBase } from "./scripts/download-base.mjs";

const OUT = resolve(__dirname, "site-dist");
const PAGE = resolve(__dirname, "site/index.html");
const RELEASES = resolve(__dirname, "site/releases.html");
const DEMO = resolve(__dirname, "demo.html");
const SOUNDS = resolve(__dirname, "sounds");

function releaseLinks(): Plugin {
  const { version } = JSON.parse(readFileSync(resolve(__dirname, "src-tauri/tauri.conf.json"), "utf8"));
  const publicBase = downloadBase();
  const local = !process.env.VERCEL && process.env.MOKO_SITE_LOCAL_DOWNLOADS === "1";
  const redirects = process.env.VERCEL && process.env.MOKO_SITE_RELEASE_REDIRECTS === "1";
  const base = publicBase ? versionDownloadBase(publicBase, version).href
    : redirects ? `./downloads/v${version}/`
    : local ? "./downloads/" : undefined;

  return {
    name: "moko-release-links",
    transformIndexHtml(html, { filename }) {
      if (filename !== RELEASES) return;
      html = html.replace("%MOKO_RELEASE_VERSION%", version);
      if (!base) return html;
      return html
        .replace(/data-release-downloads hidden/, "data-release-downloads")
        .replace(/data-release-status>/, "data-release-status hidden>")
        .replace(/data-package="([\w.-]+)"/g, (_, file: string) =>
          `href="${base}${file.replace("VERSION", version)}"${local ? " download" : ""}`);
    },
  };
}

/**
 * Moko's sounds, fetched as sounds/<name>.wav next to the page: served in dev
 * (for the page at /site/ and demo.html at the root), copied on build.
 */
function siteSounds(): Plugin {
  return {
    name: "moko-site-sounds",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const m = /^\/(?:site\/)?sounds\/([^/?\\]+)/.exec(req.url ?? "");
        if (!m) return next();
        const name = decodeURIComponent(m[1]);
        const file = join(SOUNDS, name);
        if (extname(name) !== ".wav" || name.includes("/") || name.includes("\\") || !existsSync(file)) return next();
        res.setHeader("Content-Type", "audio/wav");
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      if (!existsSync(SOUNDS)) return;
      const out = resolve(OUT, "sounds");
      mkdirSync(out, { recursive: true });
      for (const f of readdirSync(SOUNDS)) if (f.endsWith(".wav")) copyFileSync(resolve(SOUNDS, f), resolve(out, f));
    },
  };
}

/**
 * The site builds from the repository root so demo.html and its imports
 * resolve as in the app. Move the website pages up from site-dist/site/
 * to the publish root and keep their relative asset links correct.
 */
function pagesAtRoot(): Plugin {
  return {
    name: "moko-site-page-at-root",
    apply: "build",
    closeBundle() {
      const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
      for (const page of ["index.html", "releases.html"]) {
        const nested = resolve(OUT, "site", page);
        if (!existsSync(nested)) continue;
        let html = readFileSync(nested, "utf8").replace(/(\s(?:src|href|content)=["'])\.\.\//g, "$1./");
        if (page === "index.html" && productionHost && /^[a-z0-9.-]+$/i.test(productionHost)) {
          const url = `https://${productionHost}/`;
          html = html.replace("</head>", [
            `  <link rel="canonical" href="${url}" />`,
            `  <meta property="og:url" content="${url}" />`,
            `  <meta property="og:image" content="${url}og.jpg" />`,
            `  <meta name="twitter:image" content="${url}og.jpg" />`,
            "</head>",
          ].join("\n  "));
        }
        writeFileSync(resolve(OUT, page), html);
      }
      rmSync(resolve(OUT, "site"), { recursive: true, force: true });
    },
  };
}

/** In dev, the root of the server is the repository: send "/" to the page. */
function devLanding(): Plugin {
  return {
    name: "moko-site-dev-landing",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url !== "/" && req.url !== "/index.html") return next();
        res.statusCode = 302;
        res.setHeader("Location", "/site/");
        res.end();
      });
    },
  };
}

export default defineConfig({
  root: __dirname,
  base: "./",
  // og.jpg lives at a fixed URL for social cards: site/public is copied as is.
  publicDir: resolve(__dirname, "site/public"),
  // A missing page is a 404 (the "Try it" frame checks for demo.html), not index.html.
  appType: "mpa",
  plugins: [releaseLinks(), pagesAtRoot(), devLanding(), siteSounds()],
  clearScreen: false,
  server: {
    port: 5180,
    host: "127.0.0.1",
    open: "/site/",
    // Same as the app: cargo's files under target/ crash Vite's watcher on Windows.
    watch: { ignored: ["**/target/**", "**/src-tauri/**", "**/site-dist/**"] },
  },
  preview: { port: 5181, host: "127.0.0.1" },
  build: {
    outDir: OUT,
    emptyOutDir: true,
    target: ["es2020", "chrome100", "edge100", "firefox100", "safari15"],
    sourcemap: false,
    // Files, not data: URLs, so the page stays small and pictures are cached.
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        site: PAGE,
        releases: RELEASES,
        ...(existsSync(DEMO) ? { demo: DEMO } : {}),
      },
    },
  },
});
