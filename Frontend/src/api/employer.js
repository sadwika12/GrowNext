import { api, clean, paged, unwrap } from "./client.js";

export const getEmployerStats = () => api.get("/employer/stats").then(unwrap);
export const listMyJobs = (params) => api.get("/employer/jobs", { params: clean(params) }).then(unwrap);
export const createJob = (body) => api.post("/employer/jobs", body).then(unwrap);
export const updateJob = (id, body) => api.patch(`/employer/jobs/${id}`, body).then(unwrap);
export const closeJob = (id) => api.delete(`/employer/jobs/${id}`).then(unwrap);

// Returns { items, meta }.
export const listApplicants = (params) =>
  api.get("/employer/applications", { params: clean(params) }).then(paged);
export const reviewApplicant = (id, status) => api.patch(`/employer/applications/${id}`, { status }).then(unwrap);