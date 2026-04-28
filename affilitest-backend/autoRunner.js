const User = require("./models/User");
const Offer = require("./models/Offer");
const TestResult = require("./models/TestResult");

const testLinkWithPlaywright = require('./playwrightHandler');

const runners = {}; // Keeps track of setIntervals

const startOfferRunner = (offer) => {
  if (runners[offer._id]) return; // Already running

  const intervalMs = offer.interval * 60 * 1000;

  const intervalId = setInterval(async () => {
    try {
      // Check user credits
      const user = await User.findById(offer.userId);
      if (!user || user.credits <= 0) {
        console.log(`Paused: Insufficient Credits for offer ${offer.name}`);
        // Disable the offer in the database
        await Offer.findByIdAndUpdate(offer._id, { status: "inactive" });
        // Stop the in-memory runner
        stopOfferRunner(offer._id);
        return;
      }

      const result = await testLinkWithPlaywright(offer.link, offer.device, offer.country);

      // Deduct credit
      await User.findByIdAndUpdate(offer.userId, { $inc: { credits: -1 } });

      await TestResult.create({
        offerId: offer._id,
        redirects: result.redirects,
        ipInfo: result.ipInfo,
        ipScoreHTML: result.ipScoreHTML,
        timestamp: new Date(),
      });

      console.log(`🔁 Test result saved for ${offer.name} (${offer._id}). Credits: ${user.credits - 1}`);
    } catch (err) {
      console.error(`❌ Auto test failed for ${offer.name}:`, err.message);
    }
  }, intervalMs);

  runners[offer._id] = intervalId;
};

const stopOfferRunner = (offerId) => {
  if (runners[offerId]) {
    clearInterval(runners[offerId]);
    delete runners[offerId];
    console.log(`⛔ Stopped auto test for offer ${offerId}`);
  }
};

const initAutoRunners = async () => {
  const activeOffers = await Offer.find({ status: "active" });
  activeOffers.forEach(startOfferRunner);
};

module.exports = {
  startOfferRunner,
  stopOfferRunner,
  initAutoRunners,
};
