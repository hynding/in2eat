import type { Metadata } from "next";
import { pageMetadata } from "@/shared/lib/site";
import { listEntries } from "@/domains/content/repository";
import { NearbyTakeout } from "@/domains/location/components/NearbyTakeout";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = pageMetadata({ title: "Takeout", path: "/takeout/" });

export default function TakeoutPage() {
  const places = listEntries("takeout");
  return (
    <>
      <PageHeader eyebrow="Collect" title="Takeout" lead="Menus from places that cook for you to pick up." />
      <NearbyTakeout places={places} />
    </>
  );
}
