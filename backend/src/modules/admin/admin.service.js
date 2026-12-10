import { prisma } from "../../lib/prisma.js";
import { publicUserSelect } from "../../lib/selects.js";
import { AppError } from "../../utils/AppError.js";
import { buildMeta, skipTake } from "../../utils/pagination.js";
import { includeFor, toApiShape } from "../opportunities/opportunities.shape.js";

export async function getStats() {
  // One round trip: all queries run in a single transaction.
  const [users, published, pendingSubmissions, openReports, applications, byType] = await prisma.$transaction([
    prisma.user.count(),
    prisma.opportunity.count({ where: { status: "PUBLISHED" } }),
    prisma.submission.count({ where: { status: "PENDING" } }),
    prisma.report.count({ where: { status: "OPEN" } }),
    prisma.application.count(),
    prisma.opportunity.groupBy({ by: ["type"], where: { status: "PUBLISHED" }, _count: { _all: true } }),
  ]);

  return {
    users,
    publishedOpportunities: published,
    pendingSubmissions,
    openReports,
    applications,
    publishedByType: Object.fromEntries(byType.map((row) => [row.type, row._count._all])),
  };
}

// Same shape as the student list, but includes DRAFT and ARCHIVED so admins can manage them.
export async function listAllOpportunities(adminId, { status, type, q, page, limit }) {
  const where = {
    ...(status && { status }),
    ...(type && { type }),
    ...(q && {
      OR: ["title", "organization"].map((field) => ({ [field]: { contains: q, mode: "insensitive" } })),
    }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.opportunity.findMany({
      where,
      include: includeFor(adminId),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...skipTake(page, limit),
    }),
    prisma.opportunity.count({ where }),
  ]);

  return { items: items.map((item) => toApiShape(item)), meta: buildMeta(page, limit, total) };
}

export async function listUsers({ role, q, page, limit }) {
  const where = {
    ...(role && { role }),
    ...(q && {
      OR: ["name", "email"].map((field) => ({ [field]: { contains: q, mode: "insensitive" } })),
    }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: publicUserSelect, // never the password hash
      orderBy: { createdAt: "desc" },
      ...skipTake(page, limit),
    }),
    prisma.user.count({ where }),
  ]);

  return { items, meta: buildMeta(page, limit, total) };
}

export async function changeUserRole(adminId, userId, role) {
  if (userId === adminId) {
    throw new AppError(400, "You cannot change your own role");
  }
  // If the id does not exist, Prisma throws P2025 and the error handler answers 404.
  return prisma.user.update({ where: { id: userId }, data: { role }, select: publicUserSelect });
}
