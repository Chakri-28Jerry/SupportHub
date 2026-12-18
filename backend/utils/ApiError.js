/**
 * Operational error with an HTTP status code. Thrown by controllers/middleware
 * and converted to a JSON response by the central error handler.
 */
class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
