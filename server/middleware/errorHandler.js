function errorHandler(err, _req, res, _next) {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  if (err?.name === "ValidationError") {
    return res.status(400).json({ message: "Validation failed" });
  }

  if (err?.code === 11000) {
    return res.status(409).json({ message: "User already exists" });
  }

  if (
    err?.name === "MongoNetworkError" ||
    err?.name === "MongooseServerSelectionError"
  ) {
    return res
      .status(503)
      .json({ message: "Database service unavailable. Please try again." });
  }

  console.error("Unhandled server error:", err?.message || err);

  return res.status(err?.statusCode || 500).json({
    message: err?.publicMessage || "Internal server error",
  });
}

module.exports = errorHandler;
