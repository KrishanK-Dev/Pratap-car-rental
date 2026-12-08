// middlewares/sanitize.js
// Strips MongoDB operator keys ($...) and dotted keys from incoming payloads in-place
// (safe with Express 5 read-only getters like req.query).

function sanitizeObject(obj) {
  if (!obj || typeof obj !== "object") return;

  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) {
      if (typeof obj[i] === "string") {
        obj[i] = obj[i].trim();
      } else if (obj[i] && typeof obj[i] === "object") {
        sanitizeObject(obj[i]);
      }
    }
    return;
  }

  for (const key of Object.keys(obj)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete obj[key];
      continue;
    }
    const val = obj[key];
    if (typeof val === "string") {
      obj[key] = val.trim();
    } else if (val && typeof val === "object") {
      sanitizeObject(val);
    }
  }
}

module.exports = function sanitizeInput(req, res, next) {
  sanitizeObject(req.body);
  sanitizeObject(req.params);
  sanitizeObject(req.query);
  next();
};
