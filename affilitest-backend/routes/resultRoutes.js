const express = require("express");
const router = express.Router();
const TestResult = require("../models/TestResult");

// Create a new test result
// router.post("/", async (req, res) => {
//   try {
//     const result = new TestResult(req.body);
//     await result.save();
//     res.status(201).json(result);
//   } catch (err) {
//     console.error("Failed to save test result:", err);
//     res.status(500).json({ error: "Server error" });
//   }
// });

// Get all test results for a specific offer
router.get("/offer/:offerId", async (req, res) => {
  try {
    const results = await TestResult.find({ offerId: req.params.offerId }).sort({ timestamp: -1 });
    res.json(results);
  } catch (err) {
    console.error("Failed to get results:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// DELETE: Remove a specific test result by ID
router.delete("/:id", async (req, res) => {
  try {
    await TestResult.findByIdAndDelete(req.params.id);
    res.json({ message: "Test result deleted" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
