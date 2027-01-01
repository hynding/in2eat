import type { Metadata } from "next";
import { pageMetadata } from "@/shared/lib/site";
import { listEntries } from "@/domains/content/repository";
import { RecipeCard } from "@/domains/recipes/components/RecipeCard";
import { splitCocktails } from "@/domains/recipes/lib/categories";
import { CardGrid } from "@/shared/ui/Card";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Section } from "@/shared/ui/Section";

export const metadata: Metadata = pageMetadata({ title: "Recipes", path: "/recipes/" });

export default function RecipesPage() {
  const recipes = listEntries("recipes");
  const { dishes, cocktails } = splitCocktails(recipes);
  return (
    <>
      <PageHeader eyebrow="Cook" title="Recipes" lead={`${recipes.length} recipes, from weeknight dinners to cocktails.`}>
        <a href="#cocktails">Jump to {cocktails.length} cocktails</a>
      </PageHeader>
      <Section title="Food and soft drinks">
        <CardGrid>{dishes.map((r) => <RecipeCard key={r.slug} recipe={r} />)}</CardGrid>
      </Section>
      <Section title="Cocktails" id="cocktails">
        <CardGrid>{cocktails.map((r) => <RecipeCard key={r.slug} recipe={r} />)}</CardGrid>
      </Section>
    </>
  );
}
