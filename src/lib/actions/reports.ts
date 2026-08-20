"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireActiveMember, requireModerator } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

const reportSchema = z.object({
  targetType: z.enum(["USER", "PROFILE", "LISTING", "MESSAGE", "BUSINESS", "EVENT"]),
  targetId: z.string().min(1),
  reason: z.enum([
    "FAKE_PROFILE",
    "HARASSMENT",
    "SPAM",
    "SCAM",
    "INAPPROPRIATE_CONTENT",
    "WRONG_INFORMATION",
    "OTHER",
  ]),
  details: z.string().trim().max(1000).optional(),
});

export interface ReportState {
  error?: string;
  sent?: boolean;
}

/**
 * Reporting is deliberately cheap for the reporter and traceable for us: the
 * reporter's id is always recorded, so the report queue is not anonymous and
 * cannot be used as a weapon without leaving a trail.
 */
export async function submitReportAction(
  _prev: ReportState,
  formData: FormData,
): Promise<ReportState> {
  const viewer = await requireActiveMember();

  const parsed = reportSchema.safeParse({
    targetType: formData.get("targetType"),
    targetId: formData.get("targetId"),
    reason: formData.get("reason"),
    details: formData.get("details") || undefined,
  });

  if (!parsed.success) return { error: "Please choose a reason." };

  const { targetType, targetId, reason, details } = parsed.data;

  // One open report per person per thing — repeat clicks are not more signal.
  const existing = await prisma.report.findFirst({
    where: {
      reporterId: viewer.id,
      targetType,
      targetId,
      status: { in: ["OPEN", "REVIEWING"] },
    },
    select: { id: true },
  });

  if (existing) return { sent: true };

  await prisma.report.create({
    data: {
      reporterId: viewer.id,
      targetType,
      targetId,
      reason,
      details: details ?? null,
    },
  });

  revalidatePath("/admin/reports");
  return { sent: true };
}

export async function resolveReportAction(formData: FormData): Promise<void> {
  const moderator = await requireModerator();

  const reportId = String(formData.get("reportId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);

  if (!["actioned", "dismissed", "reviewing"].includes(decision)) {
    throw new Error("Invalid request.");
  }

  const status =
    decision === "actioned"
      ? "ACTIONED"
      : decision === "dismissed"
        ? "DISMISSED"
        : "REVIEWING";

  await prisma.$transaction([
    prisma.report.update({
      where: { id: reportId },
      data: {
        status,
        handledById: moderator.id,
        handledAt: new Date(),
        resolutionNote: note || null,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: moderator.id,
        action: `report_${decision}`,
        targetType: "REPORT",
        targetId: reportId,
      },
    }),
  ]);

  revalidatePath("/admin/reports");
}
