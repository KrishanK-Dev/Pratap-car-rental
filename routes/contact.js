const express = require("express");
const { body } = require("express-validator");
const router = express.Router();
const nodemailer = require("nodemailer");
const validate = require("../middlewares/validate");

// POST /api/contact
router.post(
  "/",
  [
    body("name").trim().isLength({ min: 2, max: 100 }).withMessage("Your name is required"),
    body("email").isEmail().normalizeEmail().withMessage("Valid email address is required"),
    body("subject").optional().trim().isLength({ max: 150 }),
    body("message").trim().isLength({ min: 5, max: 3000 }).withMessage("Message must be at least 5 characters"),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { name, email, subject, message } = req.body;

      if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        return res.status(503).json({
          msg: "Email service is not configured on the server yet. Please contact us directly by phone.",
        });
      }

      const escapeHtml = (str) =>
        String(str || "").replace(/[&<>"']/g, (c) =>
          ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
        );

      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      const mailOptions = {
        from: `"Pratap Car Rental" <${process.env.EMAIL_USER}>`,
        replyTo: email,
        to: process.env.ADMIN_EMAIL || process.env.EMAIL_USER,
        subject: `New Contact Inquiry: ${subject || "General Inquiry"}`,
        html: `
          <h3>New Contact Inquiry from Pratap Car Rental</h3>
          <p><b>Name:</b> ${escapeHtml(name)}</p>
          <p><b>Email:</b> ${escapeHtml(email)}</p>
          <p><b>Subject:</b> ${escapeHtml(subject || "General Inquiry")}</p>
          <p><b>Message:</b></p>
          <p>${escapeHtml(message).replace(/\n/g, "<br/>")}</p>
          <hr />
          <p style="color:#64748b">Sent from Pratap Car Rental Contact Form</p>
        `,
      };

      await transporter.sendMail(mailOptions);
      res.json({ msg: "Message sent successfully! Our team will respond shortly." });
    } catch (err) {
      console.error("Contact form error:", err);
      next(err);
    }
  }
);

module.exports = router;
