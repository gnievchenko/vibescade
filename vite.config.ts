import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig(({ mode }) =>
  mode === "demo"
    ? {
        // Static demo for GitHub Pages: no Worker, sample data, relative URLs
        base: "./",
        publicDir: "demo/public",
        build: { outDir: "dist-demo" },
        plugins: [react(), tailwindcss()],
      }
    : {
        plugins: [react(), tailwindcss(), cloudflare()],
      },
);
