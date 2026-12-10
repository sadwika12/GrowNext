import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// CSRF defence, layer 2 (layer 1 is the SameSite=Lax cookie).
//
// Browsers always attach an Origin header to cross-site POST/PUT/PATCH/DELETE
// requests. If that header is present and is not our frontend, we reject it.
// Requests with no Origin header (Postman, curl) are allowed: they are not
// browsers, so they cannot be tricked into riding a victim's cookie.
export function originCheck(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }
  const origin = req.get("origin");
  if (origin && origin !== env.CLIENT_ORIGIN) {
    throw new AppError(403, "Cross-origin request blocked");
  }
  next();
}
