import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as reportsController from "../reports/reports.controller.js";
import { listReportsSchema, resolveReportSchema } from "../reports/reports.schemas.js";
import * as submissionsController from "../submissions/submissions.controller.js";
import { approveSchema, rejectSchema, reviewListSchema } from "../submissions/submissions.schemas.js";
import * as adminController from "./admin.controller.js";
import { adminOpportunitiesSchema, changeRoleSchema, listUsersSchema } from "./admin.schemas.js";

const router = Router();

// One guard for the whole router: every route below is ADMIN-only, including any you add later.
router.use(authenticate, authorize("ADMIN"));

router.get("/stats", adminController.stats);

router.get("/opportunities", validate(adminOpportunitiesSchema), adminController.listOpportunities);

router.get("/submissions", validate(reviewListSchema), submissionsController.listForReview);
router.post("/submissions/:id/approve", validate(approveSchema), submissionsController.approve);
router.post("/submissions/:id/reject", validate(rejectSchema), submissionsController.reject);

router.get("/reports", validate(listReportsSchema), reportsController.list);
router.patch("/reports/:id", validate(resolveReportSchema), reportsController.resolve);

router.get("/users", validate(listUsersSchema), adminController.listUsers);
router.patch("/users/:id/role", validate(changeRoleSchema), adminController.changeRole);

export default router;
