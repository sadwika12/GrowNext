import { api, clean, paged } from "./client.js";

// meta.unreadCount is the number for the bell badge.
export const listNotifications = (params) => api.get("/notifications", { params: clean(params) }).then(paged);
export const markRead = (id) => api.patch(`/notifications/${id}/read`);
export const markAllRead = () => api.post("/notifications/read-all");
