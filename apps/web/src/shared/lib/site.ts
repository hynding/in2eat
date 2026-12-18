import type { Metadata } from "next";
import { basePath } from "./base-path";

/** Public origin the site is served from, used for canonical links, the sitemap and share previews. */
export const siteOrigin = (process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "https://hynding.github.io").replace(/\/+$/, "");

export const siteName = "In2Eat";
export const siteDescription = "Recipes to cook, takeout menus nearby, and delivery services that reach you.";

/** "/recipes/pad-thai/" → "https://hynding.github.io/in2eat/recipes/pad-thai/" */
export const absoluteUrl = (path: string): string => `${siteOrigin}${basePath}${path}`;

/** An entry image is a site path or an https URL. */
export const imageUrl = (image: string): string => (image.startsWith("http") ? image : absoluteUrl(image));

const defaultImage = { url: absoluteUrl("/icons/icon-512.png"), width: 512, height: 512, alt: siteName };

interface PageMetadataInput {
  readonly title?: string;
  readonly description?: string;
  /** Site path with a trailing slash, e.g. "/recipes/". */
  readonly path: string;
  readonly type?: "website" | "article";
  /** Path under the site or an https URL. */
  readonly image?: string;
}

/** Title, description, canonical link and Open Graph/Twitter tags for one page. */
export function pageMetadata({ title, description = siteDescription, path, type = "website", image }: PageMetadataInput): Metadata {
  const url = absoluteUrl(path);
  const images = image ? [{ url: imageUrl(image) }] : [defaultImage];
  const shareTitle = title ? `${title} · ${siteName}` : siteName;
  return {
    ...(title && { title }),
    description,
    alternates: { canonical: url },
    openGraph: { type, siteName, title: shareTitle, description, url, images, locale: "en_US" },
    twitter: { card: image ? "summary_large_image" : "summary", title: shareTitle, description, images: images.map((i) => i.url) },
  };
}
