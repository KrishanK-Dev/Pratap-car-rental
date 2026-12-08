const express = require("express");
const { body } = require("express-validator");
const router = express.Router();
const validate = require("../middlewares/validate");
const { auth } = require("../middlewares/auth");
const {
  register,
  login,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");

// ✅ Register & Login
router.post(
  "/register",
  [
    body("name").trim().isLength({ min: 2, max: 80 }).withMessage("Full name must be at least 2 characters"),
    body("email").isEmail().normalizeEmail().withMessage("Valid email address is required"),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  ],
  validate,
  register
);

router.post(
  "/login",
  [
    body("email").isEmail().normalizeEmail().withMessage("Valid email address is required"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  validate,
  login
);

// ✅ Current user profile
router.get("/me", auth, (req, res) => {
  res.json({
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
  });
});

// ✅ Forgot & Reset Password
router.post(
  "/forgot-password",
  [body("email").isEmail().normalizeEmail().withMessage("Valid email address is required")],
  validate,
  forgotPassword
);

router.post(
  "/reset-password",
  [
    body("token").notEmpty().withMessage("Reset token is required"),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  ],
  validate,
  resetPassword
);

module.exports = router;
