// An error we expect and want to show to the client (wrong password, not found...).
// Anything that is NOT an AppError is treated as an unexpected bug by the error handler.
export class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.details = details;
  }
}
