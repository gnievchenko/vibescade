import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";

/** Cloudflare Web Analytics for vibescade.com. Built site only, so local runs aren't counted. */
const webAnalytics: Plugin = {
  name: "web-analytics",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "script",
      attrs: {
        type: "module",
        src: "https://static.cloudflareinsights.com/beacon.min.js",
        // Public by design: it only says which site a visit belongs to
        "data-cf-beacon": '{"token": "bfe292e9153a4d469a3dac18fddf23e3"}',
      },
      injectTo: "body",
    },
  ],
};

export default defineConfig(({ mode }) =>
  mode === "demo"
    ? {
        // Static site for GitHub Pages: no Worker, linked games only, relative URLs
        base: "./",
        publicDir: "catalog/public",
        build: { outDir: "dist-demo" },
        plugins: [react(), tailwindcss(), webAnalytics],
      }
    : {
        plugins: [react(), tailwindcss(), cloudflare()],
      },
);
