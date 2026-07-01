import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Root of the repo, used to resolve the "@/*" import alias in tests.
const root = fileURLToPath(new URL(".", import.meta.url)).replace(/[\\/]$/, "");

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
  resolve: {
    alias: {
      // `server-only` throws outside an RSC bundler context; stub it in tests.
      "server-only": fileURLToPath(
        new URL("./test/stubs/server-only.ts", import.meta.url),
      ),
      "@": root,
    },
  },
});
