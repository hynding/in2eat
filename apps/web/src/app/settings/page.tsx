import type { Metadata } from "next";
import { pageMetadata } from "@/shared/lib/site";
import { SettingsPanel } from "@/domains/settings/components/SettingsPanel";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = pageMetadata({ title: "Settings", path: "/settings/" });

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" lead="Make In2Eat yours. Sign in to keep your settings on every device." />
      <SettingsPanel />
    </>
  );
}
