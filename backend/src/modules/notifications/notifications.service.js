import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { buildMeta, skipTake } from "../../utils/pagination.js";

export async function listNotifications(userId, { page, limit, unreadOnly }) {
  const where = { userId, ...(unreadOnly && { isRead: false }) };

  const [items, total, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, ...skipTake(page, limit) }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }), // for the bell badge in the UI
  ]);

  return { items, meta: { ...buildMeta(page, limit, total), unreadCount } };
}

export async function markRead(userId, id) {
  // userId in the filter: you can only mark your own notifications.
  const { count } = await prisma.notification.updateMany({ where: { id, userId }, data: { isRead: true } });
  if (count === 0) {
    throw new AppError(404, "Notification not found");
  }
}

export async function markAllRead(userId) {
  const { count } = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return count;
}
