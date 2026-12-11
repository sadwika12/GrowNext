import { z } from "zod";
import { resumeRef, skillNameList } from "../../utils/common.schemas.js";

const optionalText = (max) => z.string().trim().max(max).nullable().optional();

export const updateProfileSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(100).optional(),
      college: optionalText(150),
      branch: optionalText(150),
      graduationYear: z.number().int().min(2000).max(2100).nullable().optional(),
      bio: optionalText(500),
      resumeUrl: resumeRef.nullable().optional(),
    })
    .refine((body) => Object.keys(body).length > 0, "Send at least one field to update"),
});

export const setSkillsSchema = z.object({
  body: z.object({ skills: skillNameList(30) }),
});