import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/shared/lib/site";

export const dynamic = "force-static";

/**
 * Crawlers only read robots.txt at a domain root, so this takes effect once the site has a
 * custom domain. Under the GitHub Pages sub-path, submit the sitemap in Search Console instead.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: absoluteUrl("/sitemap.xml") };
}
