// const mongoose = require("mongoose");

// const OfferSchema = new mongoose.Schema({
//   name: String,
//   link: String,
//   country: String,
//   device: String,
//   interval: Number, // in minutes
//   status: { type: String, default: "active" },
// }, { timestamps: true });

// module.exports = mongoose.model("Offer", OfferSchema);

const mongoose = require("mongoose");

const OfferSchema = new mongoose.Schema({
  name: String,
  link: String,
  country: String,
  device: String,
  interval: {
    type: Number,
    // default: 5,
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  status: {
    type: String,
    enum: ["active", "inactive"],
    default: "active",
  },
}, { timestamps: true });

module.exports = mongoose.model("Offer", OfferSchema);
