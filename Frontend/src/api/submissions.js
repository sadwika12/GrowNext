import { api, clean, paged, unwrap } from "./client.js";

export const createSubmission = (body) => api.post("/submissions", body).then(unwrap);
export const listMySubmissions = (params) => api.get("/submissions/mine", { params: clean(params) }).then(paged);
