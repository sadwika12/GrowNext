// Controllers translate HTTP into service calls and back. No business logic here.
import { clearAuthCookie, setAuthCookie } from "../../lib/cookies.js";
import { signToken } from "../../lib/jwt.js";
import * as authService from "./auth.service.js";

// Express 5 forwards errors from async functions to the error handler
// automatically, so no try/catch is needed.

export async function register(req, res) {
  const user = await authService.registerUser(req.validated.body);
  // No cookie here: after registering, the person logs in themselves.
  res.status(201).json({ data: { user } });
}

export async function login(req, res) {
  const user = await authService.loginUser(req.validated.body);
  setAuthCookie(res, signToken(user));
  res.json({ data: { user } });
}

export function logout(req, res) {
  clearAuthCookie(res);
  res.json({ data: { message: "Logged out" } });
}

// authenticate middleware has already put the user on req.
export function me(req, res) {
  res.json({ data: { user: req.user } });
}