import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * Creates the very first admin on their first sign-in.
 *
 * There is a chicken-and-egg problem in an invite-only app: nobody can be
 * approved until an admin exists, and an admin cannot sign in until they
 * exist. The CLI (`npm run bootstrap:admin`) solves it for anyone with a
 * terminal. This solves it for a deployment where the only tools are the
 * hosting dashboard and a browser.
 *
 * Security decisions flagged for review:
 *
 *  1. It fires only when the database contains NO admin at all. Once one
 *     exists this path is dead, so the variable cannot be used later to
 *     escalate someone quietly.
 *  2. The email must match BOOTSTRAP_ADMIN_EMAIL exactly, and Google must
 *     have verified it — the caller checks `email_verified` first.
 *  3. Setting the variable requires access to the hosting dashboard, which
 *     is already full control over the deployment. It grants nothing that
 *     someone with that access did not already have.
 *  4. The creation is written to the audit log.
 *
 * Clear BOOTSTRAP_ADMIN_EMAIL once you are in. Nothing breaks if you forget,
 * but there is no reason to leave it set.
 */
export async function claimFirstAdmin(email: string): Promise<boolean> {
  const configured = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  if (!configured || configured !== email.toLowerCase()) return false;

  const existingAdmin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    select: { id: true },
  });

  // Someone is already in charge. This is not a way to join them.
  if (existingAdmin) return false;

  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      name: email.split("@")[0] || "Admin",
      emailVerified: new Date(),
      role: "ADMIN",
      status: "ACTIVE",
      communityVerified: true,
      verifiedAt: new Date(),
    },
    select: { id: true },
  });

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: "bootstrap_admin_claimed",
      targetType: "USER",
      targetId: user.id,
      metadata: { via: "BOOTSTRAP_ADMIN_EMAIL" },
    },
  });

  return true;
}
