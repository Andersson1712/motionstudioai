import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

export default defineConfig({
  server: { host: true, port: 8080 },
  plugins: [
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tailwindcss(),
    // Redirige el entry del server de TanStack Start a src/server.ts (envoltorio de errores SSR).
    tanstackStart({ server: { entry: "server" } }),
    viteReact(),
    nitro({ preset: "node-server" }),
  ],
});
