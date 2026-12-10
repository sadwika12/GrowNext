import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./employer.controller.js";
import {
  createJobSchema,
  jobIdSchema,
  listApplicantsSchema,
  listJobsSchema,
  reviewApplicationSchema,
  updateJobSchema,
} from "./employer.schemas.js";

const router = Router();
router.use(authenticate, authorize("EMPLOYER"));

router.get("/stats", controller.stats);
router.get("/jobs", validate(listJobsSchema), controller.listJobs);
router.post("/jobs", validate(createJobSchema), controller.createJob);
router.patch("/jobs/:id", validate(updateJobSchema), controller.updateJob);
router.delete("/jobs/:id", validate(jobIdSchema), controller.closeJob);

router.get("/applications", validate(listApplicantsSchema), controller.listApplications);
router.patch("/applications/:id", validate(reviewApplicationSchema), controller.reviewApplication);

export default router;