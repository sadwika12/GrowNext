import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { buildMeta, skipTake } from "../../utils/pagination.js";
import { getUserSkillSet } from "../opportunities/opportunities.service.js";
import { includeFor, toApiShape } from "../opportunities/opportunities.shape.js";

export async function listSaved(userId, { page, limit }) {
  // Only still-published listings are shown; archived ones quietly disappear.
  const where = { userId, opportunity: { status: "PUBLISHED" } };

  const [[rows, total], userSkills] = await Promise.all([
    prisma.$transaction([
      prisma.savedOpportunity.findMany({
        where,
        include: { opportunity: { include: includeFor(userId) } },
        orderBy: { savedAt: "desc" },
        ...skipTake(page, limit),
      }),
      prisma.savedOpportunity.count({ where }),
    ]),
    getUserSkillSet(userId),
  ]);

  return {
    items: rows.map((row) => ({ ...toApiShape(row.opportunity, userSkills), savedAt: row.savedAt })),
    meta: buildMeta(page, limit, total),
  };
}

export async function saveOpportunity(userId, opportunityId) {
  const opportunity = await prisma.opportunity.findFirst({
    where: { id: opportunityId, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!opportunity) {
    throw new AppError(404, "Opportunity not found");
  }

  // upsert = "insert, or do nothing if the row already exists". Safe to call repeatedly.
  // userId_opportunityId is the name Prisma generates for the composite primary key.
  await prisma.savedOpportunity.upsert({
    where: { userId_opportunityId: { userId, opportunityId } },
    update: {},
    create: { userId, opportunityId },
  });
}

// deleteMany does not throw if nothing matched, which makes "unsave" idempotent too.
export async function unsaveOpportunity(userId, opportunityId) {
  await prisma.savedOpportunity.deleteMany({ where: { userId, opportunityId } });
}
