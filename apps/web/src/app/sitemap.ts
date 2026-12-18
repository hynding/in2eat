import type { MetadataRoute } from "next";
import { listEntries } from "@/domains/content/repository";
import { absoluteUrl } from "@/shared/lib/site";

export const dynamic = "force-static";

const staticPaths = ["/", "/recipes/", "/takeout/", "/delivery/", "/search/", "/submit/"];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries = (["recipes", "takeout", "delivery"] as const).flatMap((collection) =>
    listEntries(collection).map((entry) => ({
      url: absoluteUrl(`/${collection}/${entry.slug}/`),
      ...(entry.updated && { lastModified: entry.updated }),
    })),
  );
  return [...staticPaths.map((path) => ({ url: absoluteUrl(path) })), ...entries];
}
