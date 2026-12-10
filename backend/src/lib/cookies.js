import { env, isProduction } from "../config/env.js";

export const AUTH_COOKIE_NAME = "oh_token";

const cookieOptions = {
  httpOnly: true, // JavaScript in the page cannot read it, so XSS cannot steal the token
  secure: isProduction, // only sent over HTTPS in production
  sameSite: "lax", // not sent on cross-site POSTs: the first line of CSRF defence
  path: "/",
};

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: env.JWT_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
  });
}

// To delete a cookie the options (path, sameSite...) must match how it was set.
export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, cookieOptions);
}
