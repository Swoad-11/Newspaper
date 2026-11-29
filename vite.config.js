import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load GNEWS_API_KEY from .env (no VITE_ prefix, so it never reaches the
  // browser bundle).
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react()],
    server: {
      // In dev, mirror the Vercel function in api/news/[endpoint].js:
      // /api/news/<endpoint>?... -> https://gnews.io/api/v4/<endpoint>?...&apikey=...
      proxy: {
        "/api/news": {
          target: "https://gnews.io",
          changeOrigin: true,
          rewrite: (path) => {
            const url = new URL(path, "http://localhost");
            url.searchParams.set("apikey", env.GNEWS_API_KEY ?? "");
            return url.pathname.replace(/^\/api\/news/, "/api/v4") + url.search;
          },
        },
      },
    },
  };
});
