const express = require("express");
const router = express.Router();
const Offer = require("../models/Offer");
const TestResult = require("../models/TestResult");
const testLinkWithPlaywright = require("../playwrightHandler");
const authMiddleware = require("../middleware/auth"); // Import


const { startOfferRunner, stopOfferRunner } = require("../autoRunner");

// POST: Create a new offer AND start automated tests
router.post("/", authMiddleware, async (req, res) => {
  try {
    const User = require("../models/User"); // Import User model

    // 1. Check if user has credits BEFORE creating
    const user = await User.findById(req.user.userId);
    if (!user || user.credits <= 0) {
      return res.status(403).json({ error: "Insufficient credits to add offer" });
    }

    const offer = new Offer({ ...req.body, userId: req.user.userId }); // Save userId
    const savedOffer = await offer.save();
    console.log("✅ Offer saved:", savedOffer);

    // Run 1st test immediately
    const result = await testLinkWithPlaywright(savedOffer.link, savedOffer.device, savedOffer.country);

    // 2. Deduct credit
    await User.findByIdAndUpdate(req.user.userId, { $inc: { credits: -1 } });
    console.log(`📉 deducted 1 credit from user ${req.user.userId}`);

    await new TestResult({
      offerId: savedOffer._id,
      redirects: result.redirects,
      ipInfo: result.ipInfo,
      ipScoreHTML: result.ipScoreHTML,
      timestamp: new Date(),
    }).save();

    console.log("✅ First test result saved for:", savedOffer._id);

    // Start recurring test runner if offer is active
    if (savedOffer.status === "active") {
      startOfferRunner(savedOffer);
      console.log("🚀 Auto test runner started for:", savedOffer._id);
    }

    res.status(201).json(savedOffer);
  } catch (err) {
    console.error("❌ Error saving offer + first test:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// GET: All offers for the specific user
router.get("/", authMiddleware, async (req, res) => {
  try {
    const offers = await Offer.find({ userId: req.user.userId }).sort({ createdAt: -1 });
    res.json(offers);
  } catch (err) {
    console.error("Failed to fetch offers:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// DELETE: Remove an offer by ID (only if owned by user)
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const deletedOffer = await Offer.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });

    if (!deletedOffer) {
      return res.status(404).json({ error: "Offer not found or unauthorized" });
    }

    stopOfferRunner(req.params.id); // Stop ongoing runner

    // 🔥 Cascade Delete: Remove all test results for this offer
    await TestResult.deleteMany({ offerId: req.params.id });

    res.status(200).json({ message: "Offer deleted" });
  } catch (err) {
    console.error("Failed to delete offer:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// PATCH: Update offer status (active/inactive) (only if owned by user)
router.patch("/:id/status", authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;

    // 🔥 SECURITY: Prevent activating if credits are 0
    if (status === "active") {
      const User = require("../models/User"); // Ensure User model is loaded
      const user = await User.findById(req.user.userId);
      if (!user || user.credits <= 0) {
        return res.status(403).json({ error: "Insufficient credits" });
      }
    }
    const updated = await Offer.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { status },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Offer not found or unauthorized" });
    }

    if (status === "active") {
      startOfferRunner(updated);
    } else {
      stopOfferRunner(updated._id);
    }

    res.json(updated);
  } catch (err) {
    console.error("Failed to update offer status:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
