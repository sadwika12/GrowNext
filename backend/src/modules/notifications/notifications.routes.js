import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import * as notificationsController from "./notifications.controller.js";
import { listNotificationsSchema, notificationIdSchema } from "./notifications.schemas.js";

const router = Router();
router.use(authenticate);

router.get("/", validate(listNotificationsSchema), notificationsController.list);
router.post("/read-all", notificationsController.markAllRead);
router.patch("/:id/read", validate(notificationIdSchema), notificationsController.markRead);

export default router;
