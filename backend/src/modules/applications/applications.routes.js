import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as applicationsController from "./applications.controller.js";
import {
  applicationIdSchema,
  createApplicationSchema,
  listApplicationsSchema,
  updateApplicationSchema,
} from "./applications.schemas.js";

const router = Router();
router.use(authenticate, authorize("STUDENT")); // employers and admins have no student features

router.get("/", validate(listApplicationsSchema), applicationsController.list);
router.post("/", validate(createApplicationSchema), applicationsController.create);
router.patch("/:id", validate(updateApplicationSchema), applicationsController.update);
router.delete("/:id", validate(applicationIdSchema), applicationsController.remove);

export default router;