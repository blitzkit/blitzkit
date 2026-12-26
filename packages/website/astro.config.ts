import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import locales from "@blitzkit/i18n/locales.json";
import { defineConfig } from "astro/config";

export default defineConfig({
  devToolbar: { enabled: false },

  vite: {
    server: {
      allowedHosts: [".trycloudflare.com", "dev.blitzkit.app"],
      // Cloudflare otherwise makes browsers keep CSS modules for hours
      headers: { "CDN-Cache-Control": "no-store" },
    },
    oxc: { target: "es2022" },
    build: {
      cssCodeSplit: false,
      // Vite's own defaults; Astro's esnext makes Lightning CSS drop vendor prefixes
      cssTarget: [
        "chrome111",
        "edge111",
        "firefox114",
        "safari16.4",
        "ios16.4",
      ],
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
  prefetch:
    process.env.NODE_ENV === "production"
      ? { defaultStrategy: "hover", prefetchAll: true }
      : false,

  // The default strips the spaces between inline elements on separate lines
  compressHTML: true,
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
