const puppeteer = require("puppeteer");
const axios = require("axios");
const userAgents = require("./userAgents");
const { getProxyConfig } = require("./proxyConfig");

const MAX_PROXY_RETRIES = 5; // 🔥 Max attempts to find a good proxy
const GOOD_PROXY_SCORE_THRESHOLD = 0; // 🔥 Perfect proxy has 0 bad score

const testLinkWithPuppeteer = async (url, device, country) => {
  const { SP_USERNAME, SP_PASSWORD } = process.env;

  // Helper to get a random proxy address
  const getRandomProxyAddress = () => {
    try {
      const proxyData = getProxyConfig(country);
      const proxyHost = proxyData.proxyHost;
      const proxyPort = proxyData.proxyPort;
      return `${proxyHost}:${proxyPort}`;
    } catch (err) {
      console.log("❌ Country not supported:", err.message);
      return null;
    }
  };

  let proxyAddress = getRandomProxyAddress();
  if (!proxyAddress) throw new Error("No proxy address available");

  let proxyIP = null;
  let ipScoreHTML = "<p>No proxy score available.</p>";
  let ipInfo = {};

  let goodProxyFound = false;
  let attempts = 0;

  // 🎯 Try to find a good proxy
  while (!goodProxyFound && attempts < MAX_PROXY_RETRIES) {
    console.log(`🔁 Attempting with proxy: ${proxyAddress} (try ${attempts + 1})`);

    const browser = await puppeteer.launch({
      headless: true,
      args: [
        `--proxy-server=http://${proxyAddress}`,
        "--no-sandbox",
        "--disable-setuid-sandbox",
      ],
    });

    const page = await browser.newPage();

    await page.authenticate({
      username: SP_USERNAME,
      password: SP_PASSWORD,
    });

    try {
      await page.goto("https://pro.ip-api.com/json/?key=82LH3HgJ6w0DP7N", {
        waitUntil: "networkidle2",
        timeout: 15000,
      });

      const ipText = await page.evaluate(() => document.body.innerText);
      ipInfo = JSON.parse(ipText);
      // pro.ip-api.com uses 'query' for the IP address
      proxyIP = ipInfo?.query || ipInfo?.ip;

      if (proxyIP) {
        const maxmindUrl = `https://minfraud.maxmind.com/app/ipauth_http?l=MvPo6Ife3yEN&i=${proxyIP}`;
        const scoreRes = await axios.get(maxmindUrl);
        ipScoreHTML = scoreRes.data;

        console.log("📊 MaxMind Proxy Score:", ipScoreHTML);

        // 🔥 DISABLED STRICT CHECK AS PER USER REQUEST
        // if (ipScoreHTML.includes("proxyScore=0.00") || ipScoreHTML.includes("Excellent") || ipScoreHTML.includes("Good ✓")) {
        console.log("✅ Proxy accepted (Score Ignored):", proxyIP);
        goodProxyFound = true;
        await page.close(); // Close current tab
        break; // ✅ Ready to proceed
        // } else {
        //   console.log("⚠️ Bad proxy detected, retrying...");
        // }
      } else {
        console.log("⚠️ No proxy IP detected, retrying...");
      }
    } catch (err) {
      console.log("❌ Error during proxy check:", err.message);
    } finally {
      await browser.close();
    }

    // Retry
    attempts++;
    proxyAddress = getRandomProxyAddress();
  }

  if (!goodProxyFound) {
    throw new Error("❌ Could not find a good proxy after multiple attempts.");
  }

  // ✅ Launch browser with good proxy
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      `--proxy-server=http://${proxyAddress}`,
      "--no-sandbox",
      "--disable-setuid-sandbox",
    ],
  });

  const page = await browser.newPage();
  await page.authenticate({
    username: SP_USERNAME,
    password: SP_PASSWORD,
  });

  // ✅ Set random user-agent
  const uaList = userAgents[device] || userAgents.desktop;
  const randomUA = uaList[Math.floor(Math.random() * uaList.length)];
  await page.setUserAgent(randomUA);

  // ✅ Set viewport
  if (device === "android") {
    await page.setViewport({ width: 412, height: 915, isMobile: true });
  } else if (device === "ios") {
    await page.setViewport({ width: 390, height: 844, isMobile: true });
  } else if (device === "tablet") {
    await page.setViewport({ width: 800, height: 1280, isMobile: true });
  } else {
    await page.setViewport({ width: 1366, height: 768, isMobile: false });
  }

  // ✅ Capture redirects
  const redirects = [];
  page.on("request", (request) => {
    if (request.isNavigationRequest()) {
      redirects.push(request.url());
    }
  });

  // ✅ Test original link
  try {
    await page.goto(url, { waitUntil: "networkidle2", timeout: 20000 });
  } catch (error) {
    console.log("Navigation error:", error.message);
  }

  await browser.close();

  return {
    redirects,
    ipInfo,
    ipScoreHTML,
    usedProxy: `http://${SP_USERNAME}:****@${proxyAddress}`,
  };
};

module.exports = testLinkWithPuppeteer;
