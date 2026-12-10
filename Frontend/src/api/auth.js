import { api, unwrap } from "./client.js";

export const registerUser = (body) => api.post("/auth/register", body).then(unwrap).then((data) => data.user);
export const loginUser = (body) => api.post("/auth/login", body).then(unwrap).then((data) => data.user);
export const logoutUser = () => api.post("/auth/logout");
export const fetchCurrentUser = () => api.get("/auth/me").then(unwrap).then((data) => data.user);
