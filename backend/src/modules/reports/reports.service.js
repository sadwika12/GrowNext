import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { buildMeta, skipTake } from "../../utils/pagination.js";


export async function createReport(reporterId, { opportunityId, reason, details }) {
  const opportunity = await prisma.opportunity.findFirst({
    where: { id: opportunityId, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!opportunity) {
    throw new AppError(404, "Opportunity not found");
  }

  // One open report per person per listing, so nobody can flood the review queue.
  const alreadyOpen = await prisma.report.findFirst({
    where: { opportunityId, reporterId, status: "OPEN" },
    select: { id: true },
  });
  if (alreadyOpen) {
    throw new AppError(409, "You have already reported this listing and it is still being reviewed");
  }

  return prisma.report.create({ data: { opportunityId, reporterId, reason, details } });
}

export async function listReports({ status, page, limit }) {
  const where = { status };
  const [items, total] = await prisma.$transaction([
    prisma.report.findMany({
      where,
      include: {
        opportunity: { select: { id: true, title: true, organization: true, status: true } },
        reporter: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "asc" },
      ...skipTake(page, limit),
    }),
    prisma.report.count({ where }),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

export async function resolveReport(id, { status, archiveOpportunity }) {
  return prisma.$transaction(async (tx) => {
    // Claim the report (same pattern as submissions): only an OPEN report can be closed, once.
    const { count } = await tx.report.updateMany({ where: { id, status: "OPEN" }, data: { status } });
    if (count === 0) {
      const exists = await tx.report.findUnique({ where: { id }, select: { id: true } });
      throw exists ? new AppError(409, "This report is already closed") : new AppError(404, "Report not found");
    }

    const report = await tx.report.findUnique({ where: { id } });

    if (archiveOpportunity) {
      await tx.opportunity.update({ where: { id: report.opportunityId }, data: { status: "ARCHIVED" } });
    }

    await tx.notification.create({
      data: {
        userId: report.reporterId,
        type: "SYSTEM",
        message:
          status === "RESOLVED"
            ? "Thanks for your report. We reviewed the listing and took action."
            : "Thanks for your report. We reviewed the listing and no change was needed.",
      },
    });

    return report;
  });
}
