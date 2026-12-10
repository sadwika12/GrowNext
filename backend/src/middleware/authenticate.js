import { AUTH_COOKIE_NAME } from "../lib/cookies.js";
import { verifyToken } from "../lib/jwt.js";
import { prisma } from "../lib/prisma.js";
import { publicUserSelect } from "../lib/selects.js";
import { AppError } from "../utils/AppError.js";

// Protects a route. Reads the JWT from the HttpOnly cookie, verifies it, then
// loads the user from the database and attaches it as req.user.
//
// Why hit the database if the token already has the id and role? Because then
// a deleted user or a role change takes effect immediately instead of
// waiting for the token to expire. The cost is one query per request.
export async function authenticate(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    throw new AppError(401, "Authentication required");
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new AppError(401, "Invalid or expired session");
  }

  const user = await prisma.user.findUnique({
    where: { id: Number(payload.sub) },
    select: publicUserSelect,
  });
  if (!user) {
    throw new AppError(401, "Invalid or expired session");
  }

  req.user = user;
  next();
}
