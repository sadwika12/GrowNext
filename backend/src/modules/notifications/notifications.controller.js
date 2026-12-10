import * as notificationsService from "./notifications.service.js";

export async function list(req, res) {
  const { items, meta } = await notificationsService.listNotifications(req.user.id, req.validated.query);
  res.json({ data: items, meta });
}

export async function markRead(req, res) {
  await notificationsService.markRead(req.user.id, req.validated.params.id);
  res.json({ data: { read: true } });
}

export async function markAllRead(req, res) {
  const updated = await notificationsService.markAllRead(req.user.id);
  res.json({ data: { updated } });
}
