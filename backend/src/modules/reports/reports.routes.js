import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import * as reportsController from "./reports.controller.js";
import { createReportSchema } from "./reports.schemas.js";

const router = Router();
router.use(authenticate);

// Any logged-in user can report a listing. Reviewing reports is in the admin module.
router.post("/", validate(createReportSchema), reportsController.create);

export default router;
