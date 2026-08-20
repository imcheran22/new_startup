import type { Metadata } from "next";

import { Container, PageHeader } from "@/components/ui/layout";
import { requireActiveMember } from "@/lib/authz";
import { getMarketplaceFilterOptions } from "@/lib/queries/marketplace";

import { ListingForm } from "./listing-form";

export const metadata: Metadata = { title: "New listing" };

export default async function NewListingPage() {
  await requireActiveMember("/marketplace/new");
  const { categories, chapters } = await getMarketplaceFilterOptions();

  return (
    <Container className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Marketplace"
        title="List something"
        description="Sell it, trade it, or offer a service. Members can see who you are, so describe it honestly."
      />
      <ListingForm categories={categories} chapters={chapters} />
    </Container>
  );
}
