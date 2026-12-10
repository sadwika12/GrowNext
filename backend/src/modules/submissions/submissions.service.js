import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { buildMeta, skipTake } from "../../utils/pagination.js";
import { skillLinks } from "../opportunities/opportunities.shape.js";

const MAX_PENDING_PER_USER = 10;

// ---------------------------------------------------------------- Student side

export async function createSubmission(userId, input) {
  const pending = await prisma.submission.count({ where: { submittedById: userId, status: "PENDING" } });
  if (pending >= MAX_PENDING_PER_USER) {
    throw new AppError(429, `You already have ${MAX_PENDING_PER_USER} submissions waiting for review`);
  }
  return prisma.submission.create({ data: { ...input, submittedById: userId } });
}

export async function listMine(userId, { page, limit }) {
  const where = { submittedById: userId };
  const [items, total] = await prisma.$transaction([
    prisma.submission.findMany({ where, orderBy: { createdAt: "desc" }, ...skipTake(page, limit) }),
    prisma.submission.count({ where }),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

// ---------------------------------------------------------------- Admin side

export async function listForReview({ status, page, limit }) {
  const where = { status };
  const [items, total] = await prisma.$transaction([
    prisma.submission.findMany({
      where,
      include: { submittedBy: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "asc" }, // oldest first: first come, first reviewed
      ...skipTake(page, limit),
    }),
    prisma.submission.count({ where }),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

// Step 1 of both approve and reject: "claim" the submission.
// The UPDATE only matches while it is still PENDING, so if two admins act at the
// same time exactly one of them gets count === 1; the other is told it was already reviewed.
async function claimSubmission(tx, id, adminId, newStatus, note) {
  const { count } = await tx.submission.updateMany({
    where: { id, status: "PENDING" },
    data: { status: newStatus, reviewedById: adminId, reviewedAt: new Date(), reviewNote: note ?? null },
  });
  if (count === 0) {
    const exists = await tx.submission.findUnique({ where: { id }, select: { id: true } });
    throw exists
      ? new AppError(409, "This submission has already been reviewed")
      : new AppError(404, "Submission not found");
  }
  return tx.submission.findUnique({ where: { id } });
}

export async function approveSubmission(adminId, id, { note, skills }) {
  // Everything inside the callback is ONE transaction: if any line throws, all changes roll back.
  return prisma.$transaction(async (tx) => {
    const submission = await claimSubmission(tx, id, adminId, "APPROVED", note);

    const opportunity = await tx.opportunity.create({
      data: {
        title: submission.title,
        organization: submission.organization,
        description: submission.description,
        type: submission.type,
        applyUrl: submission.applyUrl,
        deadline: submission.deadline,
        status: "PUBLISHED",
        publishedAt: new Date(),
        createdById: adminId,
        skills: { create: skillLinks(skills) },
        // If the student told us where they found it, keep that as the first source.
        sources: submission.sourceUrl
          ? { create: [{ name: "Community submission", url: submission.sourceUrl }] }
          : undefined,
      },
      select: { id: true },
    });

    // Link the submission to the listing it produced.
    const linked = await tx.submission.update({
      where: { id },
      data: { opportunityId: opportunity.id },
    });

    await tx.notification.create({
      data: {
        userId: submission.submittedById,
        type: "SUBMISSION_REVIEWED",
        message: `Your submission "${submission.title}" was approved and is now live.`,
      },
    });

    return linked;
  });
}

export async function rejectSubmission(adminId, id, { note }) {
  return prisma.$transaction(async (tx) => {
    const submission = await claimSubmission(tx, id, adminId, "REJECTED", note);

    await tx.notification.create({
      data: {
        userId: submission.submittedById,
        type: "SUBMISSION_REVIEWED",
        message: `Your submission "${submission.title}" was not accepted: ${note}`,
      },
    });

    return submission;
  });
}
