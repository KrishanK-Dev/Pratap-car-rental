// middlewares/validate.js
const { validationResult } = require("express-validator");

module.exports = function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const list = errors.array();
    return res.status(400).json({
      msg: list[0]?.msg || "Invalid request input",
      errors: list.map((e) => ({ field: e.path, msg: e.msg })),
    });
  }
  next();
};
