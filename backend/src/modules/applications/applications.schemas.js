import { z } from "zod";
import { idParam } from "../../utils/common.schemas.js";

export const APPLICATION_STATUSES = ["PLANNED", "APPLIED", "INTERVIEWING", "OFFERED", "REJECTED", "WITHDRAWN"];

export const listApplicationsSchema = z.object({
  query: z.object({ status: z.enum(APPLICATION_STATUSES).optional() }),
});

export const createApplicationSchema = z.object({
  body: z.object({
    opportunityId: z.coerce.number().int().positive(),
    status: z.enum(APPLICATION_STATUSES).default("PLANNED"),
    notes: z.string().trim().max(2000).optional(),
  }),
});

export const updateApplicationSchema = z.object({
  params: idParam().shape.params,
  body: z
    .object({
      status: z.enum(APPLICATION_STATUSES).optional(),
      notes: z.string().trim().max(2000).nullable().optional(),
    })
    .refine((body) => Object.keys(body).length > 0, "Send at least one field to update"),
});

export const applicationIdSchema = idParam();
