import type { Recipe } from "@in2eat/content-schema";

/** Splits recipes into cocktails and everything else, keeping the order within each. */
export function splitCocktails<R extends Pick<Recipe, "course">>(recipes: readonly R[]): { dishes: R[]; cocktails: R[] } {
  return {
    dishes: recipes.filter((r) => r.course !== "cocktail"),
    cocktails: recipes.filter((r) => r.course === "cocktail"),
  };
}
