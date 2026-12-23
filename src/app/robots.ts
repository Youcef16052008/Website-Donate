import type { MetadataRoute } from "next";
import { baseUrl } from "@/lib/request";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/member", "/card"] },
    sitemap: `${await baseUrl()}/sitemap.xml`,
  };
}
