import { api, clean, unwrap } from "./client.js";

export const listApplications = (params) => api.get("/applications", { params: clean(params) }).then(unwrap);
export const createApplication = (body) => api.post("/applications", body).then(unwrap); // { opportunityId, status?, notes? }
export const updateApplication = (id, body) => api.patch(`/applications/${id}`, body).then(unwrap); // { status?, notes? }
export const deleteApplication = (id) => api.delete(`/applications/${id}`);
