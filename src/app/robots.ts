import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
    return {
        rules: { userAgent: "*", allow: ["/", "/api/photos/"], disallow: ["/dashboard", "/api/", "/r/"] },
        sitemap: `${appUrl()}/sitemap.xml`,
    };
}
