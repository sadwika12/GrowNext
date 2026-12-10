import { Prisma } from "@prisma/client";
import { isProduction } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

export function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// The single place where every error becomes an HTTP response.
// Express recognises an error handler by its four parameters.
// Response shape is always: { error: { message, details? } }
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { message: err.message, details: err.details },
    });
  }

  // Malformed JSON in the request body (thrown by express.json()).
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: { message: "Request body is not valid JSON" } });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // P2002: a unique constraint failed (e.g. two users registering the same email at once)
    if (err.code === "P2002") {
      return res.status(409).json({ error: { message: "That record already exists" } });
    }
    // P2025: an update/delete targeted a row that does not exist
    if (err.code === "P2025") {
      return res.status(404).json({ error: { message: "Record not found" } });
    }
  }

  // Anything else is a bug. Log everything, tell the client almost nothing.
  console.error(err);
  res.status(500).json({
    error: { message: isProduction ? "Internal server error" : err.message },
  });
}
