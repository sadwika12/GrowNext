import { z } from "zod";
import { futureDate, idParam, paginationFields, skillNameList } from "../../utils/common.schemas.js";
import { OPPORTUNITY_TYPES } from "../opportunities/opportunities.schemas.js";

export const createSubmissionSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3).max(200),
    organization: z.string().trim().min(2).max(150),
    description: z.string().trim().min(10).max(5000),
    type: z.enum(OPPORTUNITY_TYPES),
    applyUrl: z.url().optional(),
    sourceUrl: z.url().optional(),
    deadline: futureDate.optional(),
  }),
});

export const listMineSchema = z.object({ query: z.object(paginationFields) });

// ---- Admin review ----

export const reviewListSchema = z.object({
  query: z.object({
    ...paginationFields,
    status: z.enum(["PENDING", "APPROVED", "REJECTED"]).default("PENDING"),
  }),
});

// The body is optional for approve: `prefault({})` means "if no body was sent, validate {} instead".
export const approveSchema = z.object({
  params: idParam().shape.params,
  body: z
    .object({
      note: z.string().trim().max(500).optional(),
      skills: skillNameList().default([]), // admin may tag skills while approving
    })
    .prefault({}),
});

export const rejectSchema = z.object({
  params: idParam().shape.params,
  body: z.object({ note: z.string().trim().min(3, "Explain why it was rejected").max(500) }),
});
