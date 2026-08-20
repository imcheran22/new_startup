import type { Metadata } from "next";

import { Container, PageHeader } from "@/components/ui/layout";
import { requireActiveMember } from "@/lib/authz";
import { getDirectoryFilterOptions } from "@/lib/queries/community";

import { BusinessForm } from "./business-form";

export const metadata: Metadata = { title: "Add your business" };

export default async function NewBusinessPage() {
  await requireActiveMember("/directory/new");
  const { categories, chapters } = await getDirectoryFilterOptions();

  return (
    <Container className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Community"
        title="Add your business"
        description="An admin checks each entry before it appears, which is what makes the verified mark worth anything."
      />
      <BusinessForm categories={categories} chapters={chapters} />
    </Container>
  );
}
