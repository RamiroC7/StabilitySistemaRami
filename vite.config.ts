import path from "path";
import react from "@vitejs/plugin-react";
// defineConfig de "vitest/config" en vez de "vite": es el mismo objeto de
// config de Vite (mismos plugins, mismo alias "@"), pero con los tipos de
// Vitest sumados encima — asi el bloque "test" de abajo no pisa nada y no
// hace falta un vitest.config.ts aparte que duplique alias/plugins.
import { configDefaults, defineConfig } from "vitest/config";
import { VitePWA } from "vite-plugin-pwa";
import { ViteImageOptimizer } from "vite-plugin-image-optimizer";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import { visualizer } from "rollup-plugin-visualizer";
import type { Plugin } from "vite";

// R2/R4: el login es la puerta de entrada y su LCP (el logo) depende de que
// baje el chunk lazy de Login + vendor-forms, que el navegador solo descubre
// despues de ejecutar el entry. Se inyecta un modulepreload SOLO cuando la URL
// es /login, asi el resto de las rutas no paga esos bytes.
function preloadLoginRoute(): Plugin {
  return {
    name: "preload-login-route",
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        const bundle = ctx.bundle;
        if (!bundle) return;
        const chunks = Object.values(bundle).flatMap((c) =>
          c.type === "chunk" ? [c] : [],
        );
        const login = chunks.find((c) =>
          /features\/auth\/Login\.tsx$/.test(c.facadeModuleId ?? ""),
        );
        if (!login) return;
        const entry = chunks.find((c) => c.isEntry);
        const already = new Set<string>(
          entry ? [entry.fileName, ...entry.imports] : [],
        );
        const files = [login.fileName, ...login.imports].filter(
          (f) => !already.has(f),
        );
        return [
          {
            tag: "script",
            injectTo: "head",
            children: `if(location.pathname==="/login"){for(var f of ${JSON.stringify(files)}){var l=document.createElement("link");l.rel="modulepreload";l.crossOrigin="";l.href="/"+f;document.head.appendChild(l)}}`,
          },
        ];
      },
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    preloadLoginRoute(),
    // Optimizar imágenes ANTES de VitePWA para que Workbox use los assets ya comprimidos
    ViteImageOptimizer({
      png: { quality: 80 },
      jpeg: { quality: 80 },
      jpg: { quality: 80 },
      webp: { lossless: false, quality: 80 },
    }),
    VitePWA({
      registerType: "autoUpdate",
      devOptions: {
        enabled: true,
        type: "module",
        navigateFallback: "index.html",
      },
      includeAssets: [
        "logo-stability.png",
        "pwa-192x192.png",
        "pwa-512x512.png",
        "splash/*.png",
      ],
      manifest: {
        name: "Stability Platform",
        short_name: "Stability",
        description: "Plataforma de entrenamiento y gestión",
        theme_color: "#09090b",
        background_color: "#09090b",
        display: "standalone",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        // Solo precachear assets estáticos e index.html (necesario para navigateFallback)
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webp,woff2}"],
        // Chunks pesados de uso puntual (exportar PDF, dashboard de metricas):
        // no se precachean para que instalar el SW no baje ~1.1 MB que la
        // mayoria nunca usa. Los cubre el runtimeCaching de JS
        // (StaleWhileRevalidate): se cachean la primera vez que se piden.
        // Trade-off: PDF/dashboard no andan offline hasta el primer uso.
        globIgnores: [
          "**/jspdf*.js",
          "**/html2canvas*.js",
          "**/vendor-charts*.js",
          "**/index.es-*.js",
          "**/purify.es-*.js",
          // Stability Wrapped 2026: solo se usa 2 semanas al año (R5).
          "**/WrappedExperience-*.js",
          "**/WrappedExperience-*.css",
          "**/vendor-html-to-image*.js",
          "**/anton-latin-*.woff2",
        ],
        // Notificaciones push de plan nuevo (public/push-sw.js).
        importScripts: ["push-sw.js"],
        cleanupOutdatedCaches: true,
        // Ambos en true: nuevo SW toma control inmediatamente
        clientsClaim: true,
        skipWaiting: true,
        // CRÍTICO para SPA: todas las navegaciones devuelven index.html
        navigateFallback: "index.html",
        // No interceptar requests a Supabase ni API
        navigateFallbackDenylist: [/^\/api/, /supabase\.co/, /\.well-known/],
        runtimeCaching: [
          // JS/CSS → StaleWhileRevalidate: sirve desde cache instantáneamente
          // y actualiza en segundo plano. Evita el bucle de recargas en iOS
          // donde NetworkFirst + timeout causaba mismatch entre HTML y chunks cacheados.
          // Los chunks Vite ya tienen hash en el nombre → cache-busting automático.
          {
            urlPattern: /\.(?:js|css)$/,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "static-resources",
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 7 * 24 * 60 * 60, // 7 días
              },
            },
          },
          // Supabase API → NetworkOnly: nunca cachear datos
          {
            urlPattern: ({ url }) => url.origin.includes(".supabase.co"),
            handler: "NetworkOnly",
            options: {
              cacheName: "api-cache",
            },
          },
          // Imágenes → CacheFirst: cachear agresivamente
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "images-cache",
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 días
              },
            },
          },
          // Google Fonts stylesheets
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com/,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "google-fonts-stylesheets",
            },
          },
          // Google Fonts webfonts
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com/,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 365 * 24 * 60 * 60, // 1 año
              },
            },
          },
        ],
      },
    }),
    // Analisis de bundle: `ANALYZE=1 npx vite build` genera stats.html (treemap)
    // y stats.json (para scripts). No corre en el build normal ni en CI.
    ...(process.env.ANALYZE
      ? [
          visualizer({ filename: "stats.html", gzipSize: true, brotliSize: true }),
          visualizer({ filename: "stats.json", template: "raw-data", gzipSize: true }),
        ]
      : []),
    // Subida de source maps a Sentry: solo cuando el build corre con el
    // token seteado (Vercel). Sin SENTRY_AUTH_TOKEN el build local/preview
    // sigue funcionando igual, simplemente no sube nada.
    // IMPORTANTE: tiene que ir al final del array de plugins (lo pide Sentry
    // para poder ver el output final de los demas plugins).
    ...(process.env.SENTRY_AUTH_TOKEN
      ? [
          sentryVitePlugin({
            org: process.env.SENTRY_ORG,
            project: process.env.SENTRY_PROJECT,
            authToken: process.env.SENTRY_AUTH_TOKEN,
            sourcemaps: {
              filesToDeleteAfterUpload: ["**/*.map"],
            },
          }),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    allowedHosts: ['.ngrok-free.dev'],
    port: 3333,
    proxy: {
      // En dev: redirige /api al mini-servidor local (api-dev-proxy.js)
      // En producción: Vercel lo maneja con la serverless function
      "/api": {
        target: "http://localhost:3334",
        changeOrigin: true,
      },
    },
  },
  esbuild: {
    // Solo se eliminan log/debug/info: console.error y console.warn quedan en
    // produccion para no perder diagnostico de problemas reales.
    pure:
      mode === "production"
        ? ["console.log", "console.debug", "console.info"]
        : [],
    drop: mode === "production" ? (["debugger"] as const) : [],
  },
  build: {
    // "hidden": genera los .map para que Sentry pueda desminificar los
    // stack traces, pero no los referencia desde el bundle publico (no
    // quedan expuestos al usuario). El plugin de arriba los borra despues
    // de subirlos cuando corre con el token.
    sourcemap: "hidden",
    // Inject <link rel="modulepreload"> for critical chunks in production HTML
    modulePreload: { polyfill: true },
    rollupOptions: {
      output: {
        manualChunks(id) {
          // React core — always loaded, keep small and isolated
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/react-is/") ||
            id.includes("node_modules/scheduler/")
          ) {
            return "vendor-react";
          }
          // Supabase — always loaded (auth init)
          if (id.includes("node_modules/@supabase/")) {
            return "vendor-supabase";
          }
          // Imagen para compartir del Wrapped — solo al tocar "Compartir"
          if (id.includes("node_modules/html-to-image/")) {
            return "vendor-html-to-image";
          }
          // Router
          if (id.includes("node_modules/react-router")) {
            return "vendor-router";
          }
          // Forms + validation — login/register pages
          if (
            id.includes("node_modules/react-hook-form/") ||
            id.includes("node_modules/@hookform/") ||
            id.includes("node_modules/zod/")
          ) {
            return "vendor-forms";
          }
          // Charts — only BusinessMetrics page
          if (id.includes("node_modules/recharts/")) {
            return "vendor-charts";
          }
          // jspdf / html2canvas: NO se agrupan acá a propósito. Se importan de
          // forma dinámica (await import) desde useExportPlanPDF y MacrocycleTab,
          // así Rollup los deja en un chunk async que sólo se baja al exportar.
          // Agruparlos acá volvía a meter el helper __vitePreload en ese chunk y
          // el entry terminaba dependiendo de él (modulepreload en index.html).
          // DnD — only NewPlan page
          if (id.includes("node_modules/@dnd-kit/")) {
            return "vendor-dnd";
          }
          // UI utilities (lucide, radix, class utils, sonner, zustand)
          if (
            id.includes("node_modules/lucide-react/") ||
            id.includes("node_modules/@radix-ui/") ||
            id.includes("node_modules/clsx/") ||
            id.includes("node_modules/tailwind-merge/") ||
            id.includes("node_modules/class-variance-authority/") ||
            id.includes("node_modules/sonner/") ||
            id.includes("node_modules/zustand/")
          ) {
            return "vendor-ui";
          }
        },
      },
    },
  },
  test: {
    // Funciones puras (fechas, metricas, agrupacion) — no hace falta un DOM.
    environment: "node",
    // Los e2e (Playwright) tienen su propio runner: que Vitest no los levante.
    exclude: [...configDefaults.exclude, "e2e/**"],
    // Fija reloj/zona horaria antes de cada test (ver vitest.setup.ts). Sin
    // esto, un test con fechas puede pasar en una maquina y fallar en otra
    // (o en el servidor de CI) solo por la hora/zona en la que corre.
    setupFiles: ["./vitest.setup.ts"],
  },
}));
