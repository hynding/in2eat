import { describe, expect, it } from "vitest";
import type { Recipe } from "@in2eat/content-schema";
import { recipeJsonLd, serializeJsonLd } from "./structured-data";

const recipe: Recipe = {
  title: "Pad Thai",
  summary: "Noodles.",
  tags: ["noodles"],
  cuisine: "thai",
  course: "main",
  diet: [],
  servings: 2,
  time: { prep: 25, cook: 10 },
  ingredients: [{ items: [{ name: "rice noodles", quantity: 6, unit: "oz" }, { name: "lime", note: "cut into wedges" }] }],
  steps: ["Soak.", "Fry."],
  source: { name: "Somewhere", url: "https://example.com/pad-thai" },
};

describe("recipeJsonLd", () => {
  const data = recipeJsonLd(recipe, "https://site.test/recipes/pad-thai/");

  it("maps times to ISO 8601 durations", () => {
    expect(data).toMatchObject({ prepTime: "PT25M", cookTime: "PT10M", totalTime: "PT35M" });
  });

  it("flattens ingredients into readable lines", () => {
    expect(data.recipeIngredient).toEqual(["6 oz rice noodles", "lime, cut into wedges"]);
  });

  it("numbers the steps and credits the source", () => {
    expect(data.recipeInstructions).toEqual([
      { "@type": "HowToStep", position: 1, text: "Soak." },
      { "@type": "HowToStep", position: 2, text: "Fry." },
    ]);
    expect(data.isBasedOn).toMatchObject({ url: "https://example.com/pad-thai" });
  });
});

describe("serializeJsonLd", () => {
  it("cannot close a script tag", () => {
    expect(serializeJsonLd({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
});
