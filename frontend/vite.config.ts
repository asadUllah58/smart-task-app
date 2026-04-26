import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    host: true, // Expose to Docker network
    port: 5173,
    proxy: {
      "/graphql": {
        target: "http://backend:4000",
        changeOrigin: true,
      },
      "/api/billing": {
        target: "http://billing:4001",
        changeOrigin: true,
      },
      "/webhooks/stripe": {
        target: "http://billing:4001",
        changeOrigin: true,
      },
    },
  },
});
