// middlewares/errorHandler.js
const multer = require("multer");

function notFound(req, res, next) {
  if (req.originalUrl.startsWith("/api/")) {
    return res.status(404).json({ msg: "API endpoint not found" });
  }
  next();
}

function errorHandler(err, req, res, _next) {
  console.error("Unhandled Error:", err);

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ msg: "Image size must be 5 MB or less" });
    }
    return res.status(400).json({ msg: err.message || "File upload error" });
  }

  if (err.message && err.message.includes("Only image files")) {
    return res.status(400).json({ msg: err.message });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ msg: "Invalid resource ID format" });
  }

  if (err.name === "ValidationError") {
    const firstMsg = Object.values(err.errors || {})[0]?.message || "Validation failed";
    return res.status(400).json({ msg: firstMsg });
  }

  if (err.code === 11000) {
    return res.status(409).json({ msg: "Duplicate record conflict" });
  }

  const status = err.statusCode || 500;
  const isProd = process.env.NODE_ENV === "production";
  res.status(status).json({
    msg: isProd && status >= 500 ? "Internal server error" : err.message || "Server error",
  });
}

module.exports = { notFound, errorHandler };
