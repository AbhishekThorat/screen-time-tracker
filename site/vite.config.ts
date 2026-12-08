import { defineConfig, type Plugin } from "vite";
import { fileURLToPath } from "node:url";

// Builds the website (site/) into site/dist for GitHub Pages:  yarn site
//
// The demo frames run the app's real frontend from src/. The only swap is the Tauri bridge:
// "@tauri-apps/api/core" resolves to site/demo/tauri-core.ts, an in-page stand-in for the
// Rust backend. Nothing in the demo talks to a server.
const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Every page gets a strict content security policy: only this site's own files, no inline
// script or style, no third-party requests (no fonts, analytics or CDNs).
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "media-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

const securityHeaders = (): Plugin => ({
  name: "security-meta",
  transformIndexHtml: {
    order: "post",
    handler: () => [
      { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" },
      { tag: "meta", attrs: { name: "referrer", content: "no-referrer" }, injectTo: "head-prepend" },
    ],
  },
});

export default defineConfig({
  root: here("."),
  base: "./",
  publicDir: here("public"),
  plugins: [securityHeaders()],
  resolve: {
    alias: { "@tauri-apps/api/core": here("demo/tauri-core.ts") },
  },
  build: {
    outDir: here("dist"),
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: {
        index: here("index.html"),
        window: here("demo/window.html"),
        popover: here("demo/popover.html"),
      },
    },
  },
  server: { fs: { allow: [here("..")] } },
  preview: { port: 4173, strictPort: true },
});
