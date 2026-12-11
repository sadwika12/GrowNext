import { z } from "zod";
import { idParam, resumeRef } from "../../utils/common.schemas.js";

export const applySchema = z.object({
  body: z.object({
    opportunityId: z.coerce.number().int().positive(),
    coverNote: z.string().trim().min(20, "Write at least a couple of sentences about why you fit").max(2000),
    resumeUrl: resumeRef.optional(),
  }),
});

export const jobApplicationIdSchema = idParam();