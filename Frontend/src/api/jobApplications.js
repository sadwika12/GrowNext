import { api, unwrap } from "./client.js";

export const applyToJob = (body) => api.post("/job-applications", body).then(unwrap);
export const listMyJobApplications = () => api.get("/job-applications").then(unwrap);
export const withdrawJobApplication = (id) => api.delete(`/job-applications/${id}`);