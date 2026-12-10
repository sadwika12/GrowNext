import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

// The token carries only the user id (the standard "sub" claim) and role.
// Never put secrets or the password hash in a JWT: it is signed, not encrypted.
export function signToken(user) {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: `${env.JWT_EXPIRES_IN_DAYS}d`,
    algorithm: "HS256",
  });
}

// Throws if the signature is wrong or the token has expired.
// Pinning `algorithms` prevents "alg: none" style downgrade attacks.
export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
}
