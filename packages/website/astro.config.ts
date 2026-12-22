import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import locales from "@blitzkit/i18n/locales.json";
import { defineConfig } from "astro/config";

export default defineConfig({
  devToolbar: { enabled: false },

  vite: {
    server: { allowedHosts: [".trycloudflare.com", "dev.blitzkit.app"] },
    esbuild: { target: "es2022" },
    build: {
      cssCodeSplit: false,
      // Server-only packages the VFS imports lazily. Browser code reaches the VFS
      // through core, and Rollup resolves them before it drops the VFS
      rollupOptions: { external: ["@napi-rs/lzma", "steam-user", "xz-compat"] },
    },

    optimizeDeps: { exclude: ["@napi-rs/lzma"] },

    css: {
      modules: {
        // Short hashed class names in production to shrink HTML; the leading _ keeps names that start with a digit valid
        generateScopedName:
          process.env.NODE_ENV === "production"
            ? "_[hash:base64:6]"
            : undefined,
      },
    },
  },

  output: "static",
  site: "https://blitzkit.app",
  outDir: "../../dist/website",
  prefetch: { defaultStrategy: "hover", prefetchAll: true },

  build: { concurrency: 8, inlineStylesheets: "never" },

  integrations: [
    react(),
    sitemap({
      i18n: {
        defaultLocale: locales.default,
        locales: Object.fromEntries(
          locales.supported.map(({ locale }) => [locale, locale]),
        ),
      },
    }),
  ],
});
