export const successResponse = (res, message, data, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
};

export const listResponse = (res, data, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    count: data.length,
    data
  });
};

export const errorResponse = (res, statusCode, message, errors = undefined) => {
  const body = {
    success: false,
    message
  };

  if (errors) {
    body.errors = errors;
  }

  return res.status(statusCode).json(body);
};
