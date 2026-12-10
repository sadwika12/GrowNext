import { api, clean, unwrap } from "./client.js";

export const getProfile = () => api.get("/profile").then(unwrap); // { user, profile, skills }
export const updateProfile = (body) => api.patch("/profile", body).then(unwrap);
export const setSkills = (skills) => api.put("/profile/skills", { skills }).then(unwrap);
export const searchSkills = (q) => api.get("/skills", { params: clean({ q }) }).then(unwrap);
