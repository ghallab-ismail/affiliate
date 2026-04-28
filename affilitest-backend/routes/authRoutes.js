const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();
const authMiddleware = require("../middleware/auth");


// POST: Register (only from Postman, not from UI)
router.post("/register", async (req, res) => {
  try {
    const { email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      email,
      password: hashedPassword,
    });

    await user.save();
    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error("Failed to register:", err);
    res.status(500).json({ error: "Server error" });
  }
});



// GET: Current User (credits, email)
router.get("/me", authMiddleware, async (req, res) => {
  console.log("👉 GET /me route hit!"); // DEBUG
  try {
    const user = await User.findById(req.user.userId).select("-password");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    console.error("Failed to fetch user:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// POST: Login

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(400).json({ error: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: "Invalid credentials" });

    const token = jwt.sign({ userId: user._id }, "ghallab_ismail", { expiresIn: "7d" });

    res.json({ token });
  } catch (err) {
    console.error("Failed to login:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
