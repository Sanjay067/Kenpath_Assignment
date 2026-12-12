// Custom error class that includes an HTTP status code (like 400, 401, or 404).
// Used by validators and services so the error middleware can send the right status to the client.
export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}