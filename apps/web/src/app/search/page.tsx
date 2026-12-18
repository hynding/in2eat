import type { Metadata } from "next";
import { pageMetadata } from "@/shared/lib/site";
import { SearchPage } from "@/domains/search/components/SearchPage";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = pageMetadata({ title: "Search", path: "/search/" });

export default function Search() {
  return (
    <>
      <PageHeader title="Search" lead="Recipes, takeout menus and delivery services, all in one place. Works offline." />
      <SearchPage />
    </>
  );
}
