function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(error, req, res, next) {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  const status = error.status || 500;
  const message = error.status ? error.message : "Internal server error.";

  return res.status(status).json({ success: false, message });
}

module.exports = { notFound, errorHandler };