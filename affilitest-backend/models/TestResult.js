const mongoose = require("mongoose");

const TestResultSchema = new mongoose.Schema({
  offerId: { type: mongoose.Schema.Types.ObjectId, ref: "Offer" },
  timestamp: Date,
  redirects: [String],
  ipInfo: Object,
  ipScoreHTML: String,
}, { timestamps: true });

module.exports = mongoose.model("TestResult", TestResultSchema);
