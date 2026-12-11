

import express, { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { AppError } from "../../utils/AppError.js";
import { DOCX_TYPE, MAX_RESUME_BYTES, PDF_TYPE, RESUME_DIR, RESUME_NAME, saveResume } from "./uploads.service.js";

const router = Router();
// Students upload resumes; employers open them from applications, so reading stays open to any signed-in user.
router.use(authenticate);

// The browser sends the file itself as the request body, with its own type as Content-Type.
// express.raw() collects it into a Buffer, so no extra upload library is needed.
router.post(
  "/resume",
  authorize("STUDENT"),
  express.raw({ type: [PDF_TYPE, DOCX_TYPE], limit: MAX_RESUME_BYTES }),
  async (req, res) => {
    const url = await saveResume(req.body, req.headers["content-type"]?.split(";")[0]);
    res.status(201).json({ data: { url } });
  },
);

// Any signed-in user can open a resume if they have its (unguessable) link; employers need this to read applications.
router.get("/resumes/:name", (req, res) => {
  if (!RESUME_NAME.test(req.params.name)) throw new AppError(404, "File not found");
  res.setHeader("Cache-Control", "private, max-age=3600");
  res.sendFile(req.params.name, { root: RESUME_DIR, dotfiles: "deny", headers: { "Content-Disposition": "inline" } }, (error) => {
    if (error && !res.headersSent) res.status(404).json({ error: { message: "File not found" } });
  });
});

export default router;