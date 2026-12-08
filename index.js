require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const path = require("path");
const fs = require("fs");

const sanitizeInput = require("./middlewares/sanitize");
const { createRateLimiter } = require("./middlewares/rateLimiter");
const { notFound, errorHandler } = require("./middlewares/errorHandler");
const { requireAdminPage } = require("./middlewares/auth");

const app = express();
const isProd = process.env.NODE_ENV === "production";

// Trust reverse proxy (Render / Nginx) for accurate req.ip and req.protocol
app.set("trust proxy", 1);

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

// ✅ Security Headers
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'self'"],
      },
    },
  })
);

// ✅ CORS (environment allowlist in production; flexible in local dev)
const allowedOrigins = (process.env.ALLOWED_ORIGINS || process.env.CLIENT_URL || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || !isProd || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
  })
);

// ✅ Logging, Body Limits, Cookies, Sanitization
app.use(morgan(isProd ? "combined" : "dev"));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(cookieParser());
app.use(sanitizeInput);

// ✅ Rate Limiters
const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: "Too many API requests from this IP. Please slow down.",
});
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many authentication attempts. Please try again in 15 minutes.",
});
const submissionLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: "Too many requests submitted. Please try again shortly.",
});

app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);
app.use("/api/admin/login", authLimiter);
app.use("/api/admin/forgot-password", authLimiter);
app.use("/api/contact", submissionLimiter);

// ✅ Connect MongoDB
if (!process.env.MONGO_URI) {
  console.error("❌ MONGO_URI is not defined in environment variables.");
} else {
  mongoose
    .connect(process.env.MONGO_URI)
    .then(() => console.log("✅ MongoDB connected"))
    .catch((err) => console.error("❌ DB connection error:", err.message));
}

// ✅ Health Check Endpoint
app.get("/api/health", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? "ok" : "degraded",
    db: dbReady ? "connected" : "disconnected",
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// ✅ Serve uploaded vehicle images with caching
app.use(
  "/uploads",
  express.static(uploadsDir, {
    maxAge: isProd ? "7d" : "1h",
    etag: true,
  })
);

// ✅ API Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/cars", require("./routes/cars"));
app.use("/api/bookings", require("./routes/bookings"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/contact", require("./routes/contact"));

// ✅ Admin Portal Page Routes (mounted BEFORE static serving for server-side protection)
const adminDir = path.join(__dirname, "public", "admin");
const sendAdminFile = (fileName) => (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(path.join(adminDir, fileName));
};

app.get(["/admin/login", "/admin/login.html"], sendAdminFile("login.html"));
app.get(["/admin/forgot-password", "/admin/forgot-password.html"], sendAdminFile("forgot-password.html"));
app.get(["/admin/reset-password", "/admin/reset-password.html"], sendAdminFile("reset-password.html"));

app.get(
  ["/admin", "/admin/", "/admin/dashboard", "/admin/dashboard.html", "/admin/index.html"],
  requireAdminPage,
  sendAdminFile("index.html")
);
app.get(["/admin/cars", "/admin/cars.html"], requireAdminPage, sendAdminFile("cars.html"));
app.get(["/admin/bookings", "/admin/bookings.html"], requireAdminPage, sendAdminFile("bookings.html"));
app.get(["/admin/users", "/admin/users.html"], requireAdminPage, sendAdminFile("users.html"));
app.get(["/admin/settings", "/admin/settings.html"], requireAdminPage, sendAdminFile("settings.html"));
app.get(/^\/adminlte\/.*\.html$/i, requireAdminPage, (req, res) => {
  res.redirect(302, "/admin/dashboard");
});

// ✅ Serve frontend static files with smart caching
app.use(
  express.static(path.join(__dirname, "public"), {
    etag: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache");
      } else if (/\.(css|js|jpg|jpeg|png|webp|avif|svg|woff2?)$/i.test(filePath)) {
        res.setHeader("Cache-Control", isProd ? "public, max-age=604800" : "public, max-age=300");
      }
    },
  })
);

// ✅ Root fallback
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ✅ 404 & Global Error Handler
app.use(notFound);
app.use(errorHandler);

// ✅ Start Server
const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
}

module.exports = app;
