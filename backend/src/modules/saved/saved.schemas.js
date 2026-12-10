import { z } from "zod";
import { idParam, paginationFields } from "../../utils/common.schemas.js";

export const listSavedSchema = z.object({ query: z.object(paginationFields) });
export const savedParamSchema = idParam("opportunityId");
