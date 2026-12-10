import { z } from "zod";
import { idParam, paginationFields } from "../../utils/common.schemas.js";

export const REPORT_REASONS = ["EXPIRED", "WRONG_INFO", "BROKEN_LINK", "SPAM", "OTHER"];

export const createReportSchema = z.object({
  body: z.object({
    opportunityId: z.coerce.number().int().positive(),
    reason: z.enum(REPORT_REASONS),
    details: z.string().trim().max(1000).optional(),
  }),
});

export const listReportsSchema = z.object({
  query: z.object({
    ...paginationFields,
    status: z.enum(["OPEN", "RESOLVED", "DISMISSED"]).default("OPEN"),
  }),
});

export const resolveReportSchema = z.object({
  params: idParam().shape.params,
  body: z.object({
    status: z.enum(["RESOLVED", "DISMISSED"]),
    archiveOpportunity: z.boolean().default(false), // take the listing down while resolving
  }),
});
