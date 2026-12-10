import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import * as savedController from "./saved.controller.js";
import { listSavedSchema, savedParamSchema } from "./saved.schemas.js";

const router = Router();
router.use(authenticate);

router.get("/", validate(listSavedSchema), savedController.list);
router.put("/:opportunityId", validate(savedParamSchema), savedController.save);
router.delete("/:opportunityId", validate(savedParamSchema), savedController.unsave);

export default router;
