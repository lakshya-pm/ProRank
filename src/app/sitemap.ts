import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
    return ["", "/pricing", "/partners", "/privacy", "/terms"].map((path) => ({ url: `${appUrl()}${path}` }));
}
