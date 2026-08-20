import type { Metadata } from "next";

import { Card, Container, PageHeader } from "@/components/ui/layout";

export const metadata: Metadata = { title: "Terms of Service" };

/**
 * PLACEHOLDER STRUCTURE ONLY — the wording here is not legal advice and is
 * not binding. This app handles sensitive personal and matrimonial data;
 * have a lawyer write the real text before launch (Phase 5).
 */
export default function TermsPage() {
  return (
    <Container className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Terms of Service"
        description="Draft structure — not yet reviewed by a lawyer."
      />
      <Card className="border-dashed">
        <h2 className="font-medium">Sections to draft</h2>
        <ul className="mt-2 list-disc pl-5 text-sm text-text-muted">
          <li>Who may join, and that membership is invite-only and revocable</li>
          <li>Member conduct, and grounds for suspension</li>
          <li>That the platform does not process payments and is not party to any transaction</li>
          <li>That matrimony introductions carry no guarantee, and members must do their own diligence</li>
          <li>Limitation of liability and governing law</li>
        </ul>
      </Card>
    </Container>
  );
}
