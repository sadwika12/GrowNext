import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as submissionsController from "./submissions.controller.js";
import { createSubmissionSchema, listMineSchema } from "./submissions.schemas.js";

const router = Router();
router.use(authenticate, authorize("STUDENT")); // employers and admins have no student features

// Any logged-in user (a student) can submit: students need no separate account.
// Review endpoints are in the admin module.
router.post("/", validate(createSubmissionSchema), submissionsController.create);
router.get("/mine", validate(listMineSchema), submissionsController.listMine);

export default router;