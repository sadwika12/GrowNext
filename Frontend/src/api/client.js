import axios from "axios";

// One Axios instance for the whole app. Every request goes to /api/... (proxied by Vite in
// development) and withCredentials makes the browser attach the HttpOnly auth cookie.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api",
  withCredentials: true,
});

// A 401 anywhere except the auth endpoints means the session expired: tell the AuthContext.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? "";
    if (error.response?.status === 401 && !url.startsWith("/auth/")) {
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(error);
  },
);

// Backend errors always look like { error: { message, details? } }.
export function getErrorMessage(error) {
  return error.response?.data?.error?.message ?? "Could not reach the server. Check that the API is running.";
}

// [{ field, message }] -> { field: message }, for showing errors under inputs.
export function getFieldErrors(error) {
  const details = error.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};
  return Object.fromEntries(details.map((item) => [item.field, item.message]));
}

// The API rejects empty-string query values, so drop anything blank before sending.
export function clean(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== "" && value !== false),
  );
}

export const unwrap = (response) => response.data.data;
export const paged = (response) => ({ items: response.data.data, meta: response.data.meta });
