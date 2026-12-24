import type { MetadataRoute } from "next";
import { publicPaths } from "@/shared/seo";
import { siteUrl } from "@/shared/site-url";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.map((path) => ({ url: siteUrl(path) }));
}
