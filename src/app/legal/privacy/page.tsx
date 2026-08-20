import type { Metadata } from "next";

import { Card, Container, PageHeader } from "@/components/ui/layout";

export const metadata: Metadata = { title: "Privacy Policy" };

/**
 * PLACEHOLDER STRUCTURE ONLY — the wording here is not legal advice and is
 * not binding. This app handles sensitive personal and matrimonial data;
 * have a lawyer write the real text before launch (Phase 5).
 */
export default function PrivacyPage() {
  return (
    <Container className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Privacy Policy"
        description="Draft structure — not yet reviewed by a lawyer."
      />
      <Card className="border-dashed">
        <h2 className="font-medium">Sections to draft</h2>
        <ul className="mt-2 list-disc pl-5 text-sm text-text-muted">
          <li>What personal data is collected: phone number, date of birth, family details, horoscope, photographs</li>
          <li>Why matrimonial and family data is sensitive, and the lawful basis for holding it</li>
          <li>Who can see what: photo privacy tiers, income visibility, match-only fields</li>
          <li>Retention, deletion and how a member removes their profile</li>
          <li>Third-party processors: hosting, database, SMS delivery, image storage</li>
          <li>Contact for data requests</li>
        </ul>
      </Card>
    </Container>
  );
}
