import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FavoriteButton } from "@/domains/settings/components/FavoriteButton";
import { SuggestEdit } from "@/domains/submissions/components/SuggestEdit";
import { findEntry, slugParams } from "@/domains/content/repository";
import { RecipeDetail } from "@/domains/recipes/components/RecipeDetail";
import { recipeJsonLd, serializeJsonLd } from "@/domains/recipes/lib/structured-data";
import { absoluteUrl, imageUrl, pageMetadata } from "@/shared/lib/site";

type Props = { readonly params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = slugParams("recipes");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const recipe = findEntry("recipes", (await params).slug);
  return recipe
    ? pageMetadata({ title: recipe.title, description: recipe.summary, path: `/recipes/${recipe.slug}/`, type: "article", image: recipe.image })
    : {};
}

export default async function RecipePage({ params }: Props) {
  const recipe = findEntry("recipes", (await params).slug);
  if (!recipe) notFound();
  const url = absoluteUrl(`/recipes/${recipe.slug}/`);
  const image = recipe.image && imageUrl(recipe.image);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(recipeJsonLd(recipe, url, image)) }} />
      <RecipeDetail recipe={recipe} actions={<FavoriteButton id={`recipes/${recipe.slug}`} title={recipe.title} />} />
      <SuggestEdit path={`content/recipes/${recipe.slug}.yaml`} title={recipe.title} />
    </>
  );
}
