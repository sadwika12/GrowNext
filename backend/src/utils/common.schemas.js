// Zod building blocks shared by several modules.
import { z } from "zod";

// Spread into a query schema: z.object({ ...paginationFields, status: ... })
export const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
};

// Validates a numeric URL parameter, e.g. idParam() for /:id or idParam("opportunityId").
export const idParam = (name = "id") =>
  z.object({ params: z.object({ [name]: z.coerce.number().int().positive() }) });

// Skill names are lower-cased and de-duplicated so "React" and "react" become one Skill row.
const dedupeLowerCase = (names) => [...new Set(names.map((name) => name.toLowerCase()))];
export const skillNameList = (max = 15) =>
  z.array(z.string().trim().min(1).max(50)).max(max).transform(dedupeLowerCase);

export const futureDate = z.coerce.date().refine((date) => date > new Date(), "Date must be in the future");

// Query strings only contain text, so "true"/"false" must be converted by hand.
export const booleanFromQuery = z.enum(["true", "false"]).transform((value) => value === "true");

// A resume is either a normal https link or a file this server stored (see modules/uploads).
export const UPLOADED_RESUME_PATH = /^\/api\/uploads\/resumes\/[a-f0-9]{32}\.(pdf|docx)$/;
export const resumeRef = z.union([
  z.url({ protocol: /^https?$/, error: "Enter a full link, starting with https://" }).max(500),
  z.string().regex(UPLOADED_RESUME_PATH, "Upload a PDF or DOCX file, or enter a link"),
]);