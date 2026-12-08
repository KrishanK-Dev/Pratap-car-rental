// middlewares/auth.js
const jwt = require("jsonwebtoken");
const User = require("../models/User");

function extractBearer(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader) return null;
  return authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : authHeader.trim();
}

async function resolveUserFromToken(token) {
  if (!token) return null;
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id).select("-password");
  return user || null;
}

// Standard customer/API Bearer authentication
exports.auth = async (req, res, next) => {
  try {
    const token = extractBearer(req);
    if (!token) return res.status(401).json({ msg: "No token" });

    const user = await resolveUserFromToken(token);
    if (!user) return res.status(401).json({ msg: "User not found" });

    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ msg: "Token invalid or expired" });
  }
};

// Admin API authentication: accepts Bearer header OR HttpOnly adminToken cookie
exports.adminAuth = async (req, res, next) => {
  try {
    const token = extractBearer(req) || req.cookies?.adminToken;
    if (!token) return res.status(401).json({ msg: "No admin token" });

    const user = await resolveUserFromToken(token);
    if (!user) return res.status(401).json({ msg: "Admin account not found" });
    if (user.role !== "admin") return res.status(403).json({ msg: "Admin access required" });

    req.user = user;
    next();
  } catch (err) {
    res.clearCookie("adminToken", { path: "/" });
    res.status(401).json({ msg: "Admin session invalid or expired" });
  }
};

exports.adminOnly = (req, res, next) => {
  if (!req.user) return res.status(401).json({ msg: "Not authenticated" });
  if (req.user.role !== "admin") return res.status(403).json({ msg: "Admin only" });
  next();
};

// Server-side protection for Admin HTML routes (/admin/dashboard, /admin/cars, etc.)
exports.requireAdminPage = async (req, res, next) => {
  try {
    const token = req.cookies?.adminToken || extractBearer(req);
    if (!token) {
      return res.redirect(302, "/admin/login");
    }

    const user = await resolveUserFromToken(token);
    if (!user || user.role !== "admin") {
      res.clearCookie("adminToken", { path: "/" });
      return res.redirect(302, "/admin/login");
    }

    req.user = user;
    next();
  } catch {
    res.clearCookie("adminToken", { path: "/" });
    return res.redirect(302, "/admin/login");
  }
};
