import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";

// Only the opportunity fields a tracker card needs.
const opportunitySummary = {
  select: { id: true, title: true, organization: true, type: true, deadline: true, applyUrl: true, status: true },
};

export async function listApplications(userId, { status }) {
  return prisma.application.findMany({
    where: { userId, ...(status && { status }) },
    include: { opportunity: opportunitySummary },
    orderBy: { updatedAt: "desc" },
    take: 200, // a student will not track more than this; keeps the response bounded
  });
}

export async function createApplication(userId, { opportunityId, status, notes }) {
  const opportunity = await prisma.opportunity.findFirst({
    where: { id: opportunityId, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!opportunity) {
    throw new AppError(404, "Opportunity not found");
  }

  try {
    return await prisma.application.create({
      data: {
        userId,
        opportunityId,
        status,
        notes,
        appliedAt: status === "APPLIED" ? new Date() : null,
      },
      include: { opportunity: opportunitySummary },
    });
  } catch (error) {
    // P2002 = unique constraint violated: this student already tracks this opportunity.
    if (error.code === "P2002") {
      throw new AppError(409, "You are already tracking this opportunity");
    }
    throw error;
  }
}

export async function updateApplication(userId, id, changes) {
  // Filtering on userId too means other students' applications look like "not found".
  const existing = await prisma.application.findFirst({ where: { id, userId } });
  if (!existing) {
    throw new AppError(404, "Application not found");
  }

  const data = { ...changes };
  // Record the date the first time the student marks it as applied.
  if (changes.status === "APPLIED" && !existing.appliedAt) {
    data.appliedAt = new Date();
  }

  return prisma.application.update({
    where: { id },
    data,
    include: { opportunity: opportunitySummary },
  });
}

export async function deleteApplication(userId, id) {
  const { count } = await prisma.application.deleteMany({ where: { id, userId } });
  if (count === 0) {
    throw new AppError(404, "Application not found");
  }
}
