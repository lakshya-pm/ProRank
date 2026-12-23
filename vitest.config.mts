import path from "path";
import { defineConfig } from "vitest/config";

const alias = { "@": path.resolve(import.meta.dirname, "src") };

export default defineConfig({
    test: {
        projects: [
            { resolve: { alias }, test: { name: "unit", include: ["tests/unit/*.test.ts"] } },
            {
                resolve: { alias },
                // Runs the built app against a real Postgres, with stand-ins for every outside service.
                test: { name: "app", include: ["tests/app/*.test.ts"], globalSetup: "tests/app/setup.ts", testTimeout: 20_000, hookTimeout: 60_000 },
            },
        ],
    },
});
