import { AppError } from "../utils/AppError.js";

// Usage: router.post("/", validate(schema), controller)
// The schema describes { body, query, params }. On success the cleaned,
// type-converted result is placed on req.validated. Unknown fields are
// stripped, so a client sending { "role": "ADMIN" } to /register has the
// field silently dropped before it reaches any business logic.
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
  });

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.slice(1).join("."),
      message: issue.message,
    }));
    throw new AppError(400, "Validation failed", details);
  }

  req.validated = result.data;
  next();
};
