import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";

// A student's applications made through OpportunityHub (employer listings only).
const opportunitySummary = {
  select: { id: true, title: true, organization: true, type: true, location: true, isRemote: true, deadline: true, status: true },
};

export async function apply(user, { opportunityId, coverNote, resumeUrl }) {
  const opportunity = await prisma.opportunity.findFirst({
    where: { id: opportunityId, status: "PUBLISHED", acceptsApplications: true },
    select: { id: true, title: true, deadline: true, createdById: true },
  });
  if (!opportunity) throw new AppError(404, "This job is not accepting applications");
  if (opportunity.deadline && opportunity.deadline < new Date()) {
    throw new AppError(400, "The deadline for this job has passed");
  }

  let created;
  try {
    created = await prisma.jobApplication.create({
      data: { opportunityId, applicantId: user.id, coverNote, ...(resumeUrl && { resumeUrl }) },
      include: { opportunity: opportunitySummary },
    });
  } catch (error) {
    if (error.code === "P2002") throw new AppError(409, "You have already applied for this job");
    throw error;
  }

  if (opportunity.createdById) {
    await prisma.notification.create({
      data: {
        userId: opportunity.createdById,
        type: "APPLICATION_RECEIVED",
        message: `${user.name} applied for "${opportunity.title}".`,
      },
    });
  }
  return created;
}

export function listMine(userId) {
  return prisma.jobApplication.findMany({
    where: { applicantId: userId },
    include: { opportunity: opportunitySummary },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

// Withdrawing deletes the application, but only once it has not been decided yet.
export async function withdraw(userId, id) {
  const { count } = await prisma.jobApplication.deleteMany({
    where: { id, applicantId: userId, status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
  });
  if (count === 0) throw new AppError(404, "Application not found, or it has already been decided");
}