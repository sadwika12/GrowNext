import { z } from "zod";
import { futureDate, idParam, paginationFields, skillNameList } from "../../utils/common.schemas.js";

// Employers post jobs and internships. Hackathons, competitions and research are student-community listings.
const EMPLOYER_TYPES = ["JOB", "INTERNSHIP"];
const JOB_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];
const REVIEW_STATUSES = ["UNDER_REVIEW", "SHORTLISTED", "HIRED", "REJECTED"];

export const createJobSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3).max(200),
    description: z.string().trim().min(10).max(5000),
    type: z.enum(EMPLOYER_TYPES),
    organization: z.string().trim().min(2).max(150).optional(), // defaults to the employer's company name
    location: z.string().trim().max(150).optional(),
    isRemote: z.boolean().default(false),
    salary: z.string().trim().max(100).optional(),
    deadline: futureDate.optional(),
    status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"), // employer jobs go live without admin review
    skills: skillNameList().default([]),
  }),
});

// PATCH: every field optional and without defaults, so unsent fields are never overwritten.
export const updateJobSchema = z.object({
  params: idParam().shape.params,
  body: z
    .object({
      title: z.string().trim().min(3).max(200).optional(),
      description: z.string().trim().min(10).max(5000).optional(),
      type: z.enum(EMPLOYER_TYPES).optional(),
      organization: z.string().trim().min(2).max(150).optional(),
      location: z.string().trim().max(150).nullable().optional(),
      isRemote: z.boolean().optional(),
      salary: z.string().trim().max(100).nullable().optional(),
      deadline: futureDate.nullable().optional(),
      status: z.enum(JOB_STATUSES).optional(),
      skills: skillNameList().optional(),
    })
    .refine((body) => Object.keys(body).length > 0, "Send at least one field to update"),
});

export const jobIdSchema = idParam();

export const listJobsSchema = z.object({
  query: z.object({ status: z.enum(JOB_STATUSES).optional() }),
});

export const listApplicantsSchema = z.object({
  query: z.object({
    ...paginationFields,
    jobId: z.coerce.number().int().positive().optional(),
    status: z.enum(["SUBMITTED", ...REVIEW_STATUSES]).optional(),
  }),
});

export const reviewApplicationSchema = z.object({
  params: idParam().shape.params,
  body: z.object({ status: z.enum(REVIEW_STATUSES) }),
});