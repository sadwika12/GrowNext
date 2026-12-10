import { z } from "zod";

// bcrypt only uses the first 72 bytes of a password, so we cap the length.
const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters");

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

// Public sign-up can create students and employers. ADMIN accounts are never created here.
export const registerSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
      email,
      password,
      role: z.enum(["STUDENT", "EMPLOYER"]).default("STUDENT"),
      companyName: z.string().trim().min(2, "Company name must be at least 2 characters").max(150).optional(),
    })
    .superRefine((body, ctx) => {
      if (body.role === "EMPLOYER" && !body.companyName) {
        ctx.addIssue({ code: "custom", path: ["companyName"], message: "Enter your company name" });
      }
    }),
});

export const loginSchema = z.object({
  body: z.object({
    email,
    password: z.string().min(1, "Password is required"),
  }),
});