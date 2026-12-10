import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./jobApplications.controller.js";
import { applySchema, jobApplicationIdSchema } from "./jobApplications.schemas.js";

const router = Router();
router.use(authenticate, authorize("STUDENT", "CONTRIBUTOR"));

router.get("/", controller.listMine);
router.post("/", validate(applySchema), controller.apply);
router.delete("/:id", validate(jobApplicationIdSchema), controller.withdraw);

export default router;