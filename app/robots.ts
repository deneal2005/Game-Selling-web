import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/cart", "/checkout", "/dashboard", "/orders", "/pay", "/wishlist"] },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
