import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as profileController from "./profile.controller.js";
import { setSkillsSchema, updateProfileSchema } from "./profile.schemas.js";

const router = Router();
router.use(authenticate, authorize("STUDENT")); // employers and admins have no student features

router.get("/", profileController.get);
router.patch("/", validate(updateProfileSchema), profileController.update);
router.put("/skills", validate(setSkillsSchema), profileController.setSkills);

export default router;