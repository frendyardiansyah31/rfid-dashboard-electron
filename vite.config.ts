import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: process.env.NODE_ENV === "production" ? "./" : "/",
  server: {
    port: 5173,
    proxy: {
      "/rfid": {
        target: "http://localhost:3000",
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on("error", (err) => {
            console.error("[vite-proxy] /rfid error — is localhost:3000 running?", err.message);
          });
        },
      },
    },
  },
});