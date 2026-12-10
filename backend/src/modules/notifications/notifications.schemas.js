import { z } from "zod";
import { booleanFromQuery, idParam, paginationFields } from "../../utils/common.schemas.js";

export const listNotificationsSchema = z.object({
  query: z.object({ ...paginationFields, unreadOnly: booleanFromQuery.optional() }),
});

export const notificationIdSchema = idParam();
