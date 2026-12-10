import { api, clean, paged, unwrap } from "./client.js";

export const getStats = () => api.get("/admin/stats").then(unwrap);

// Listings (any status). Create / update / archive use the public /opportunities routes, which are ADMIN-only for writes.
export const listAllOpportunities = (params) => api.get("/admin/opportunities", { params: clean(params) }).then(paged);
export const createOpportunity = (body) => api.post("/opportunities", body).then(unwrap);
export const updateOpportunity = (id, body) => api.patch(`/opportunities/${id}`, body).then(unwrap);
export const archiveOpportunity = (id) => api.delete(`/opportunities/${id}`).then(unwrap);

export const listSubmissionsForReview = (params) => api.get("/admin/submissions", { params: clean(params) }).then(paged);
export const approveSubmission = (id, body) => api.post(`/admin/submissions/${id}/approve`, body).then(unwrap);
export const rejectSubmission = (id, body) => api.post(`/admin/submissions/${id}/reject`, body).then(unwrap);

export const listReports = (params) => api.get("/admin/reports", { params: clean(params) }).then(paged);
export const resolveReport = (id, body) => api.patch(`/admin/reports/${id}`, body).then(unwrap);

export const listUsers = (params) => api.get("/admin/users", { params: clean(params) }).then(paged);
export const changeUserRole = (id, role) => api.patch(`/admin/users/${id}/role`, { role }).then(unwrap);
