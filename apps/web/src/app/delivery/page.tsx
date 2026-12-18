import type { Metadata } from "next";
import { pageMetadata } from "@/shared/lib/site";
import { listEntries } from "@/domains/content/repository";
import { DeliveryNearYou } from "@/domains/location/components/DeliveryNearYou";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = pageMetadata({ title: "Delivery", path: "/delivery/" });

export default function DeliveryPage() {
  const services = listEntries("delivery");
  return (
    <>
      <PageHeader eyebrow="Get it delivered" title="Delivery services" lead="Food, drink and grocery delivery, and where each one reaches." />
      <DeliveryNearYou services={services} />
    </>
  );
}
