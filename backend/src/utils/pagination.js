// Turns page/limit into Prisma's skip/take, and builds the `meta` block of list responses.
export const skipTake = (page, limit) => ({ skip: (page - 1) * limit, take: limit });

export const buildMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});
