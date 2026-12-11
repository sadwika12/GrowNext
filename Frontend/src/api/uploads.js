import { api, unwrap } from "./client.js";

// Sends the file itself as the request body; the backend checks its type and size.
export const uploadResume = (file) =>
  api.post("/uploads/resume", file, { headers: { "Content-Type": file.type } }).then(unwrap); // { url }