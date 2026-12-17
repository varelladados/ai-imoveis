import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Testes de ponta a ponta: sobem um `next dev` próprio (porta 3218) e abrem as telas no Chrome
// instalado no computador, sem janela e sem GPU. Rodam com `npm run e2e`, fora do `npm test`.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)).replace(/[\\/]$/, "") } },
  test: {
    include: ["e2e/**/*.e2e.ts"],
    globalSetup: ["e2e/servidor.ts"],
    testTimeout: 90_000,
    hookTimeout: 180_000,
    fileParallelism: false,
  },
});
