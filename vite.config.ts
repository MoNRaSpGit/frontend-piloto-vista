import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Repo de GitHub: "frontend-piloto-vista".
export default defineConfig(({ mode }) => ({
  base: mode === "github-pages" ? "/frontend-piloto-vista/" : "/",
  plugins: [react()]
}));
