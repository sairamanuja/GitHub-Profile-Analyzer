import { errorResponse } from '../utils/response.js';

const errorMiddleware = (err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const isServerError = statusCode >= 500;
  const message = isServerError && !err.isOperational
    ? 'Internal server error'
    : err.message || 'Internal server error';

  const errors = err.errors || err.details;

  if (isServerError) {
    console.error(err);
  }

  return errorResponse(res, statusCode, message, errors);
};

export default errorMiddleware;
