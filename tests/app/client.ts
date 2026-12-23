import crypto from "crypto";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { APP, SERVICES } from "./env";
import type { Sent } from "./services";

export const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.TEST_DATABASE_URL }) });

/** Made-up numbers and addresses, different every time, so tests do not run into each other's limits. */
export const newPhone = () => `90${crypto.randomInt(1e7, 1e8)}`;
const newIp = () => `10.${crypto.randomInt(256)}.${crypto.randomInt(256)}.${crypto.randomInt(256)}`;

export const sent = async (match: (s: Sent) => boolean): Promise<Sent[]> =>
    ((await (await fetch(`${SERVICES}/sent`)).json()) as Sent[]).filter(match);

export async function codeFor(phone: string): Promise<string> {
    const texts = await sent((s) => s.path.startsWith("/sms/") && JSON.parse(s.body).numbers === phone);
    return JSON.parse(texts[texts.length - 1].body).variables_values;
}

/** One person using one browser. */
export class Visitor {
    cookies = new Map<string, string>();
    ip = newIp();

    async fetch(path: string, options: RequestInit = {}) {
        const res = await fetch(APP + path, {
            redirect: "manual",
            ...options,
            headers: {
                "x-forwarded-for": this.ip,
                "user-agent": "Mozilla/5.0 (tests)",
                cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "),
                ...options.headers,
            },
        });
        for (const line of res.headers.getSetCookie()) {
            const [, name, value] = line.match(/^([^=]+)=([^;]*)/)!;
            if (value) this.cookies.set(name, value);
            else this.cookies.delete(name);
        }
        return res;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; data: any }> {
        const raw = typeof body === "string" || body instanceof FormData;
        const res = await this.fetch(path, {
            method,
            ...(body === undefined ? {} : { body: raw ? (body as BodyInit) : JSON.stringify(body) }),
            headers: { ...(body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...headers },
        });
        return { status: res.status, data: await res.json().catch(() => null) };
    }
    post = (path: string, body: unknown = {}, headers?: Record<string, string>) => this.call("POST", path, body, headers);
    patch = (path: string, body: unknown = {}) => this.call("PATCH", path, body);
    delete = (path: string, body: unknown = {}) => this.call("DELETE", path, body);
    page = async (path: string) => {
        const res = await this.fetch(path);
        return { status: res.status, location: res.headers.get("location"), html: await res.text() };
    };
}

export async function signIn(phone = newPhone(), role?: "ADMIN" | "FRANCHISE") {
    if (role) await db.user.upsert({ where: { phone }, create: { phone, role }, update: { role } });
    const visitor = new Visitor();
    await visitor.post("/api/auth/send-code", { phone });
    const { status } = await visitor.post("/api/auth/verify", { phone, code: await codeFor(phone) });
    if (status !== 200) throw new Error(`Sign-in failed: ${status}`);
    const user = await db.user.findUniqueOrThrow({ where: { phone } });
    return Object.assign(visitor, { phone, id: user.id });
}

export async function market() {
    const name = `Market ${crypto.randomBytes(5).toString("hex")}`;
    return db.market.create({ data: { name, slug: name.toLowerCase().replace(" ", "-"), city: "Mumbai", state: "Maharashtra" } });
}

/** A signed-in shopkeeper with a shop that is already live. */
export async function shopkeeper(fields: Record<string, unknown> = {}) {
    const [owner, m] = await Promise.all([signIn(), market()]);
    const { data } = await owner.post("/api/shops", { name: "My Store", category: "Dry fruits & spices", marketId: m.id, whatsapp: owner.phone, lane: "Main lane", ...fields });
    const shop = await db.shop.update({ where: { id: data.shop.id }, data: { status: "LIVE" } });
    return { owner, shop, market: m };
}

export const givePlan = (userId: string, planId = "shop") =>
    db.subscription.create({ data: { userId, planId, cycle: "MONTHLY", status: "ACTIVE", startDate: new Date(), endDate: new Date(Date.now() + 86_400_000 * 30) } });
export const coins = async (userId: string) => (await db.user.findUniqueOrThrow({ where: { id: userId } })).coinBalance;
