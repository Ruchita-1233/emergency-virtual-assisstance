require("dotenv").config();
const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const twilio = require("twilio");

// ✅ FIXED MODEL IMPORT
const { User, Contact, SOS } = require("./models");

const app = express();
app.use(express.json());

// ================= TWILIO =================
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// ================= FRONTEND =================
app.use(express.static(path.join(__dirname, "../frontend")));

// ================= TEST =================
app.get("/api/test", (req, res) => {
  res.json({ ok: true });
});

// ================= AUTH =================
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Missing email or password" });
  }

  res.json({
    token: "test-token-123",
    user: { email }
  });
});

app.post("/api/signup", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Missing fields" });
  }

  res.json({
    token: "test-token-123",
    user: { email }
  });
});

// ================= CONTACTS =================

// ✅ GET contacts
app.get("/api/contacts", async (req, res) => {
  try {
    const contacts = await Contact.find();
    res.json({ contacts });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load contacts" });
  }
});

// ✅ ADD contact
app.post("/api/contacts", async (req, res) => {
  try {
    const { name, phone, email } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: "Name and phone required" });
    }

    const contact = new Contact({ name, phone, email });
    await contact.save();

    res.json({ success: true, contact });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to save contact" });
  }
});

// ================= SOS =================
app.post("/api/sos", async (req, res) => {
  const { phone, latitude, longitude, message } = req.body;

  if (!phone) {
    return res.status(400).json({ error: "Phone number missing" });
  }

  try {
    const msg = await client.messages.create({
      from: "whatsapp:+14155238886",
      to: `whatsapp:${phone}`,
      body: `🚨 SOS ALERT! I'm in danger and need urgent help.\n${message}\n📍 https://maps.google.com/?q=${latitude},${longitude}`
    });

    res.json({ success: true, sid: msg.sid });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({
      error: "WhatsApp failed (number not opted-in)"
    });
  }
});

// ================= DATABASE =================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.error("❌ MongoDB error", err));

// ================= FALLBACK =================
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/login.html"));
});
// Dashboard page
app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});
// ================= START =================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log("✅ Server running at http://localhost:" + PORT);
});