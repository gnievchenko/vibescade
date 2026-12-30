import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig(({ mode }) =>
  mode === "demo"
    ? {
        // Static site for GitHub Pages: no Worker, linked games only, relative URLs
        base: "./",
        publicDir: "catalog/public",
        build: { outDir: "dist-demo" },
        plugins: [react(), tailwindcss()],
      }
    : {
        plugins: [react(), tailwindcss(), cloudflare()],
      },
);
