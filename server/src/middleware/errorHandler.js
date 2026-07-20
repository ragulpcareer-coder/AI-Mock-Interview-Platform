export function notFoundHandler(_req, res) {
  return res.status(404).json({ message: "Route not found." });
}

export function errorHandler(error, _req, res, _next) {
  console.error(error);
  const statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : (error.statusCode || 500);

  return res.status(statusCode).json({
    message: statusCode >= 500 ? "Internal server error." : (error.message || "Request failed."),
  });
}
