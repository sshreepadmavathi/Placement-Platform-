const nodemailer = require("nodemailer");
const User = require("../models/user");

const otpStore = {}; // In-memory store for OTPs

// Setup Nodemailer transporter
const transporter = nodemailer.createTransport({
  service: "gmail", // You can also use "outlook" or custom SMTP
  auth: {
    user: process.env.EMAIL_USER, // your Gmail address
    pass: process.env.EMAIL_PASS, // Gmail app password
  },
});

// ================= Send OTP ================= //
exports.sendOtp = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: "Email is required" });

  // TEMPORARY: Always succeed without sending email
  console.log(`⚠️ TEMPORARY: OTP request for ${email} (no email sent)`);
  
  res.json({ message: "OTP sent successfully (bypassed for testing)" });
};

// ================= Verify OTP & Create User ================= //
exports.verifyOtp = async (req, res) => {
  const { email, otp, password, role, name, usn, branch } = req.body;

  // TEMPORARY: Skip OTP validation for testing
  if (!email || !password || !name || !usn || !branch) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  // TEMPORARY: Skip OTP check entirely
  console.log(`⚠️ TEMPORARY: Skipping OTP verification for ${email}`);

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    const newUser = new User({
      name,
      email,
      password,
      role: role || "student",
      usn,
      branch,
    });

    await newUser.save();
    console.log(`✅ TEMPORARY: User created without OTP: ${email}`);
    res.json({ message: "User created successfully (OTP bypassed for testing)" });
  } catch (err) {
    console.error("❌ User creation error:", err);
    res.status(500).json({ message: "Server error while creating user" });
  }
};