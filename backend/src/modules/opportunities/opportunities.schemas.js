import { z } from "zod";
import {
  booleanFromQuery,
  futureDate,
  idParam,
  paginationFields,
  skillNameList,
} from "../../utils/common.schemas.js";

export const OPPORTUNITY_TYPES = ["INTERNSHIP", "JOB", "HACKATHON", "COMPETITION", "RESEARCH"];

// Optional filters are simply left out of the URL by the client; an empty value like ?type= is rejected.
export const listOpportunitiesSchema = z.object({
  query: z.object({
    ...paginationFields,
    q: z.string().trim().max(100).optional(), // keyword in title, organization or description
    type: z.enum(OPPORTUNITY_TYPES).optional(),
    isRemote: booleanFromQuery.optional(),
    skill: z.string().trim().toLowerCase().max(50).optional(),
    deadlineBefore: z.coerce.date().optional(),
    sort: z.enum(["newest", "deadline"]).default("newest"),
  }),
});

export const opportunityIdSchema = idParam();

const sourceList = z
  .array(z.object({ name: z.string().trim().min(1).max(100), url: z.url() }))
  .max(5);

export const createOpportunitySchema = z.object({
  body: z.object({
    title: z.string().trim().min(3).max(200),
    organization: z.string().trim().min(2).max(150),
    description: z.string().trim().min(10).max(5000),
    type: z.enum(OPPORTUNITY_TYPES),
    location: z.string().trim().max(150).optional(),
    isRemote: z.boolean().default(false),
    applyUrl: z.url().optional(),
    deadline: futureDate.optional(),
    status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
    skills: skillNameList().default([]),
    sources: sourceList.default([]),
  }),
});

// PATCH body: every field optional and WITHOUT defaults, so fields the client
// did not send are never overwritten. `null` clears a nullable field.
export const updateOpportunitySchema = z.object({
  params: idParam().shape.params,
  body: z
    .object({
      title: z.string().trim().min(3).max(200).optional(),
      organization: z.string().trim().min(2).max(150).optional(),
      description: z.string().trim().min(10).max(5000).optional(),
      type: z.enum(OPPORTUNITY_TYPES).optional(),
      location: z.string().trim().max(150).nullable().optional(),
      isRemote: z.boolean().optional(),
      applyUrl: z.url().nullable().optional(),
      deadline: futureDate.nullable().optional(),
      status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
      skills: skillNameList().optional(), // replaces the whole skill list
      sources: sourceList.optional(), // replaces the whole source list
    })
    .refine((body) => Object.keys(body).length > 0, "Send at least one field to update"),
});
