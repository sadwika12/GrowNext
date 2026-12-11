import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as savedController from "./saved.controller.js";
import { listSavedSchema, savedParamSchema } from "./saved.schemas.js";

const router = Router();
router.use(authenticate, authorize("STUDENT")); // employers and admins have no student features

router.get("/", validate(listSavedSchema), savedController.list);
router.put("/:opportunityId", validate(savedParamSchema), savedController.save);
router.delete("/:opportunityId", validate(savedParamSchema), savedController.unsave);

export default router;