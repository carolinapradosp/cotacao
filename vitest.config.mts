import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Mesmo alias do tsconfig.json, necessário para importar a rota do Next.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
});
