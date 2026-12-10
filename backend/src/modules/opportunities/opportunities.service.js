import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { buildMeta, skipTake } from "../../utils/pagination.js";
import { includeFor, skillLinks, toApiShape } from "./opportunities.shape.js";

// The names of the skills a student has listed in their profile.
export async function getUserSkillSet(userId) {
  const rows = await prisma.userSkill.findMany({
    where: { userId },
    select: { skill: { select: { name: true } } },
  });
  return new Set(rows.map((row) => row.skill.name));
}

// Translates the validated filters into a Prisma `where` object.
// Each filter is added only if the client sent it.
function buildWhere({ q, type, isRemote, skill, deadlineBefore, sort }) {
  const where = { status: "PUBLISHED" };

  if (type) where.type = type;
  if (isRemote !== undefined) where.isRemote = isRemote;
  if (skill) where.skills = { some: { skill: { name: skill } } }; // "has at least one matching skill link"
  if (q) {
    where.OR = ["title", "organization", "description"].map((field) => ({
      [field]: { contains: q, mode: "insensitive" },
    }));
  }

  const deadline = {};
  if (deadlineBefore) deadline.lte = deadlineBefore;
  if (sort === "deadline") deadline.gte = new Date(); // "closing soon" should not list expired items
  if (Object.keys(deadline).length > 0) where.deadline = deadline;

  return where;
}

export async function listPublished(userId, filters) {
  const { page, limit, sort } = filters;
  const where = buildWhere(filters);

  // "deadline" sort: soonest first, listings without a deadline last.
  const orderBy =
    sort === "deadline"
      ? [{ deadline: { sort: "asc", nulls: "last" } }, { id: "desc" }]
      : [{ createdAt: "desc" }, { id: "desc" }];

  const [[items, total], userSkills] = await Promise.all([
    prisma.$transaction([
      prisma.opportunity.findMany({ where, include: includeFor(userId), orderBy, ...skipTake(page, limit) }),
      prisma.opportunity.count({ where }),
    ]),
    getUserSkillSet(userId),
  ]);

  return {
    items: items.map((item) => toApiShape(item, userSkills)),
    meta: buildMeta(page, limit, total),
  };
}

export async function getPublishedById(userId, id) {
  const [opportunity, userSkills] = await Promise.all([
    prisma.opportunity.findFirst({ where: { id, status: "PUBLISHED" }, include: includeFor(userId) }),
    getUserSkillSet(userId),
  ]);
  // Drafts and archived items are reported as 404 so students cannot probe for them.
  if (!opportunity) {
    throw new AppError(404, "Opportunity not found");
  }
  return toApiShape(opportunity, userSkills);
}

export async function createOpportunity(adminId, input) {
  const { skills, sources, ...fields } = input;

  const opportunity = await prisma.opportunity.create({
    data: {
      ...fields,
      createdById: adminId,
      publishedAt: fields.status === "PUBLISHED" ? new Date() : null,
      // Nested writes: Prisma inserts the opportunity, any missing Skill rows,
      // and the join rows in a single transaction.
      skills: { create: skillLinks(skills) },
      sources: { create: sources },
    },
    include: includeFor(adminId),
  });

  return toApiShape(opportunity);
}

export async function updateOpportunity(adminId, id, input) {
  const existing = await prisma.opportunity.findUnique({
    where: { id },
    select: { publishedAt: true },
  });
  if (!existing) {
    throw new AppError(404, "Opportunity not found");
  }

  const { skills, sources, ...fields } = input;
  const data = { ...fields };

  // First time it goes live, record when.
  if (fields.status === "PUBLISHED" && !existing.publishedAt) {
    data.publishedAt = new Date();
  }
  // To "replace" a list: delete the old join rows, then create the new ones, in one update.
  if (skills) data.skills = { deleteMany: {}, create: skillLinks(skills) };
  if (sources) data.sources = { deleteMany: {}, create: sources };

  const updated = await prisma.opportunity.update({
    where: { id },
    data,
    include: includeFor(adminId),
  });
  return toApiShape(updated);
}

// "Delete" is really archive: the row stays so saved items, applications and
// reports that reference it do not break, but students no longer see it.
export async function archiveOpportunity(id) {
  const archived = await prisma.opportunity.update({
    where: { id },
    data: { status: "ARCHIVED" },
    select: { id: true, status: true },
  });
  return archived;
}
