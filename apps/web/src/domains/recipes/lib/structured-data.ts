import type { Recipe } from "@in2eat/content-schema";
import { pluralize } from "../../../shared/lib/format";
import { formatQuantity } from "./quantity";
import { totalMinutes } from "./time";

const duration = (minutes: number): string => `PT${minutes}M`;

const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** schema.org Recipe data so search engines can show the page as a recipe result. */
export function recipeJsonLd(recipe: Recipe, url: string, imageUrl?: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: recipe.title,
    description: recipe.summary,
    url,
    ...(imageUrl && { image: [imageUrl] }),
    ...(recipe.updated && { dateModified: recipe.updated }),
    ...(recipe.cuisine && { recipeCuisine: capitalize(recipe.cuisine) }),
    recipeCategory: capitalize(recipe.course),
    keywords: recipe.tags.join(", "),
    recipeYield: pluralize(recipe.servings, "serving"),
    prepTime: duration(recipe.time.prep),
    cookTime: duration(recipe.time.cook),
    totalTime: duration(totalMinutes(recipe.time)),
    recipeIngredient: recipe.ingredients.flatMap((group) =>
      group.items.map((item) =>
        [item.quantity === undefined ? "" : formatQuantity(item.quantity), item.unit, item.name]
          .filter(Boolean)
          .join(" ") + (item.note ? `, ${item.note}` : ""),
      ),
    ),
    recipeInstructions: recipe.steps.map((text, i) => ({ "@type": "HowToStep", position: i + 1, text })),
    ...(recipe.source && {
      isBasedOn: recipe.source.url ? { "@type": "CreativeWork", name: recipe.source.name, url: recipe.source.url } : recipe.source.name,
    }),
  };
}

/** Serializes JSON-LD for a <script> tag, escaping "<" so content can never close the tag. */
export const serializeJsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");
