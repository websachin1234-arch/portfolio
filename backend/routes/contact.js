const express = require("express");
const { Resend } = require("resend");
const Contact = require("../models/Contact");

const router = express.Router();
const resend = new Resend(process.env.RESEND_API_KEY);

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

router.post("/", async (req, res) => {
  try {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({ success: false, error: "All fields are required" });
    }

    await Contact.create({ name, email, message });

    // Email notification (agar fail ho to bhi message save ho chuka hai)
    try {
      const { error } = await resend.emails.send({
        from: "Portfolio <onboarding@resend.dev>",
        to: process.env.NOTIFY_EMAIL,
        replyTo: email,
        subject: `New message from ${name}`,
        html: `
          <h2>New portfolio message</h2>
          <p><b>Name:</b> ${escapeHtml(name)}</p>
          <p><b>Email:</b> ${escapeHtml(email)}</p>
          <p><b>Message:</b><br>${escapeHtml(message)}</p>
        `,
      });

      if (error) console.log("Email error:", error.message);
    } catch (mailErr) {
      console.log("Email error:", mailErr.message);
    }

    res.status(201).json({ success: true, message: "Message sent successfully" });
  } catch (err) {
    console.log("Contact error:", err.message);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

module.exports = router;