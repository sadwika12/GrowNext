import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as opportunitiesController from "./opportunities.controller.js";
import {
  createOpportunitySchema,
  listOpportunitiesSchema,
  opportunityIdSchema,
  updateOpportunitySchema,
} from "./opportunities.schemas.js";

const router = Router();

// Every route needs a logged-in user. Writing also needs the ADMIN role.
router.use(authenticate);

router.get("/", validate(listOpportunitiesSchema), opportunitiesController.list);
router.get("/:id", validate(opportunityIdSchema), opportunitiesController.getOne);

router.post("/", authorize("ADMIN"), validate(createOpportunitySchema), opportunitiesController.create);
router.patch("/:id", authorize("ADMIN"), validate(updateOpportunitySchema), opportunitiesController.update);
router.delete("/:id", authorize("ADMIN"), validate(opportunityIdSchema), opportunitiesController.archive);

export default router;
