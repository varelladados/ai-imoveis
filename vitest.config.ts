import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// "@/..." é o atalho do tsconfig (a raiz do projeto); os testes de rota precisam dele.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)).replace(/[\\/]$/, "") } },
});
