const express = require('express');
const mongoose = require("mongoose");
const resultRoutes = require("./routes/resultRoutes");
const offerRoutes = require("./routes/offerRoutes");
const authRoutes = require("./routes/authRoutes");
const cors = require('cors');
const { getAllCountries } = require("./proxyConfig");
const bodyParser = require('body-parser');
const testLinkWithPlaywright = require('./playwrightHandler');
const { initAutoRunners } = require("./autoRunner");
const User = require("./models/User");
const authMiddleware = require("./middleware/auth");
require('dotenv').config();

// Global guard: prevent unhandled promise rejections from crashing the server
process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ Unhandled Rejection (caught globally):', reason?.message || reason);
});

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use("/api/auth", authRoutes);


const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/autotest";

mongoose
  .connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("MongoDB error:", err));

app.get("/api/countries", (req, res) => {
  const countries = getAllCountries();
  res.json(countries);
});

app.post('/api/test-link', authMiddleware, async (req, res) => {
  const { link, device, country } = req.body;
  const { userId } = req.user;

  try {
    // Check credits
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (user.credits <= 0) {
      return res.status(403).json({ error: "Insufficient credits. Please top up." });
    }

    const result = await testLinkWithPlaywright(link, device, country);

    // Deduct credit
    await User.findByIdAndUpdate(userId, { $inc: { credits: -1 } });

    res.json({
      resultType: "redirect",
      remainingCredits: user.credits - 1,
      ...result, // includes redirects, ipInfo, ipScoreData, usedProxy
    });
  } catch (err) {
    console.error("Test error:", err);
    res.status(500).json({ error: "Something went wrong testing the link." });
  }
});
app.use("/api/results", resultRoutes);
app.use("/api/offers", offerRoutes);

const PORT = 5000;
// app.listen(PORT, () => {
//   console.log(`Backend running at http://localhost:${PORT}`);
// });

app.listen(PORT, async () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  await initAutoRunners(); // Restore auto tests after restart
});