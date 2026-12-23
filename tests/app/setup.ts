import { execFileSync, spawn } from "child_process";
import { existsSync } from "fs";
import { APP, APP_PORT, SERVICES_PORT, appEnv } from "./env";
import { startServices } from "./services";

/** Starts the built app on an empty database whose name ends in "_test". */
export default async function setup() {
    const database = process.env.TEST_DATABASE_URL || "";
    if (!/_test(\?|$)/.test(database)) {
        throw new Error("Set TEST_DATABASE_URL to a Postgres database whose name ends in _test. Everything in it is deleted.");
    }
    if (!existsSync(".next/BUILD_ID")) throw new Error("Run `npm run build` first.");

    const env = { ...process.env, ...appEnv, DATABASE_URL: database, NODE_ENV: "production" as const };
    execFileSync("psql", [database, "-qc", 'DROP SCHEMA IF EXISTS "public" CASCADE; CREATE SCHEMA "public";'], { stdio: ["ignore", "ignore", "pipe"] });
    execFileSync("npx", ["prisma", "migrate", "deploy"], { env, stdio: ["ignore", "ignore", "pipe"] });

    const services = await startServices(SERVICES_PORT);
    const app = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(APP_PORT)], {
        env,
        stdio: ["ignore", process.env.SHOW_APP_LOG ? "inherit" : "ignore", process.env.SHOW_APP_LOG ? "inherit" : "ignore"],
    });
    for (let i = 0; ; i++) {
        if (await fetch(`${APP}/robots.txt`).then((r) => r.ok, () => false)) break;
        if (i > 60 || app.exitCode !== null) throw new Error("The app did not start. Run again with SHOW_APP_LOG=1.");
        await new Promise((r) => setTimeout(r, 500));
    }
    return () => {
        app.kill();
        services.close();
    };
}
