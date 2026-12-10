import { AppError } from "../utils/AppError.js";

// Role check. Must run AFTER authenticate, because it relies on req.user.
// Usage: router.post("/", authenticate, authorize("ADMIN"), controller)
export const authorize =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!req.user) {
      throw new AppError(401, "Authentication required");
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(403, "You do not have permission to do this");
    }
    next();
  };
