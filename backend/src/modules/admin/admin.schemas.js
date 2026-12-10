import { z } from "zod";
import { idParam, paginationFields } from "../../utils/common.schemas.js";
import { OPPORTUNITY_TYPES } from "../opportunities/opportunities.schemas.js";

export const adminOpportunitiesSchema = z.object({
  query: z.object({
    ...paginationFields,
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
    type: z.enum(OPPORTUNITY_TYPES).optional(),
    q: z.string().trim().max(100).optional(),
  }),
});

export const listUsersSchema = z.object({
  query: z.object({
    ...paginationFields,
    role: z.enum(["STUDENT", "CONTRIBUTOR", "EMPLOYER", "ADMIN"]).optional(),
    q: z.string().trim().max(100).optional(), // matches name or email
  }),
});

export const changeRoleSchema = z.object({
  params: idParam().shape.params,
  body: z.object({ role: z.enum(["STUDENT", "CONTRIBUTOR", "EMPLOYER", "ADMIN"]) }),
});