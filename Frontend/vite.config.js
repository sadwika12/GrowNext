import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // In development the browser talks only to Vite (localhost:5173). Vite forwards
    // anything starting with /api to the Express server. Because the browser sees
    // a single origin, the auth cookie is a normal first-party cookie and CORS is not involved.
    proxy: {
      "/api": { target: "http://localhost:5000" },
    },
  },
});
