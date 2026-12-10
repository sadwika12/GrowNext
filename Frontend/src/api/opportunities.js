import { api, clean, paged, unwrap } from "./client.js";

// GET /opportunities  params: page, limit, q, type, isRemote, skill, deadlineBefore, sort
export const listOpportunities = (params) => api.get("/opportunities", { params: clean(params) }).then(paged);
export const getOpportunity = (id) => api.get(`/opportunities/${id}`).then(unwrap);

export const listSaved = (params) => api.get("/saved", { params: clean(params) }).then(paged);
export const saveOpportunity = (id) => api.put(`/saved/${id}`);
export const unsaveOpportunity = (id) => api.delete(`/saved/${id}`);

// body: { opportunityId, reason, details? }
export const reportOpportunity = (body) => api.post("/reports", body).then(unwrap);
