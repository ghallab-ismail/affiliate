const { chromium } = require("playwright-extra");
const stealth = require("puppeteer-extra-plugin-stealth")();
chromium.use(stealth);
const axios = require("axios");
const userAgents = require("./userAgents");
const { getProxyConfig } = require("./proxyConfig");
const { getCountryLocale } = require("./countryLocaleMap");

const MAX_PROXY_RETRIES = 5; // 🔥 Max attempts to find a good proxy
const GOOD_PROXY_SCORE_THRESHOLD = 50; // 🔥 Max fraud score allowed (under 50 is green/low risk)

const testLinkWithPlaywright = async (url, device, country) => {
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
    let ipScoreData = null;
    let ipInfo = {};

    let goodProxyFound = false;
    let attempts = 0;

    // 🎯 Try to find a good proxy
    while (!goodProxyFound && attempts < MAX_PROXY_RETRIES) {
        console.log(`🔁 Attempting with proxy: ${proxyAddress} (try ${attempts + 1})`);

        try {
            const proxyUrl = `http://${SP_USERNAME}:${SP_PASSWORD}@${proxyAddress}`;
            console.log(`🔗 Proxy URL: http://${SP_USERNAME}:****@${proxyAddress}`);
            const HttpsProxyAgent = require('https-proxy-agent');

            // Use axios with proxy to check IP via pro.ip-api.com
            const ipRes = await axios.get("https://pro.ip-api.com/json/?key=82LH3HgJ6w0DP7N", {
                proxy: false,
                httpsAgent: new HttpsProxyAgent(proxyUrl),
                timeout: 15000,
            });

            console.log(`📥 Proxy check response status: ${ipRes.status}`);
            console.log(`📥 Proxy check response data:`, JSON.stringify(ipRes.data).substring(0, 500));

            ipInfo = ipRes.data;
            if (typeof ipInfo === 'string') {
                try { ipInfo = JSON.parse(ipInfo); } catch(e) { /* not JSON */ }
            }
            // pro.ip-api.com uses 'query' for the IP address
            proxyIP = ipInfo?.query || ipInfo?.ip;

            if (proxyIP) {
                console.log(`🌐 Proxy IP detected: ${proxyIP}`);

                // Get random User Agent for the IPQS check
                const uaList = userAgents[device] || userAgents.desktop;
                const randomUA = uaList[Math.floor(Math.random() * uaList.length)];

                let language = "en-US";
                if (country) {
                    language = `en-${country.toUpperCase()}`;
                }

                // IPQS config
                const key = '1eHVDrl46h90LQX4GQb54UyQg16ei98x';
                const strictness = 1;
                const allow_public_access_points = 'true';
                const ipqsUrl = `https://www.ipqualityscore.com/api/json/ip/${key}/${proxyIP}?user_agent=${encodeURIComponent(randomUA)}&user_language=${language}&strictness=${strictness}&allow_public_access_points=${allow_public_access_points}`;

                const scoreRes = await axios.get(ipqsUrl);
                ipScoreData = scoreRes.data;

                console.log("📊 IPQS Proxy Score Data:", JSON.stringify(ipScoreData));

                // Check the strict score
                const fraudScore = ipScoreData.fraud_score || 0;
                if (fraudScore < GOOD_PROXY_SCORE_THRESHOLD) {
                    console.log(`✅ Proxy accepted! (Score: ${fraudScore}):`, proxyIP);
                    goodProxyFound = true;
                    break; // ✅ Ready to proceed
                } else {
                    console.log(`❌ Proxy rejected! Score too high (${fraudScore}). Retrying...`);
                }
            } else {
                console.log("⚠️ No proxy IP detected in response. Full response:", JSON.stringify(ipInfo).substring(0, 500));
            }
        } catch (err) {
            console.log("❌ Error during proxy check:", err.message);
            if (err.response) {
                console.log("   Response status:", err.response.status);
                console.log("   Response data:", JSON.stringify(err.response.data).substring(0, 300));
            }
            if (err.code) console.log("   Error code:", err.code);
        }

        // Retry
        attempts++;
        proxyAddress = getRandomProxyAddress();
    }

    if (!goodProxyFound) {
        throw new Error("❌ Could not find a good proxy after multiple attempts.");
    }

    // ✅ Launch browser with good proxy
    const browser = await chromium.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    // ✅ Set viewport
    let viewport = { width: 1366, height: 768 };
    let isMobile = false;

    if (device === "android") {
        viewport = { width: 412, height: 915 };
        isMobile = true;
    } else if (device === "ios") {
        viewport = { width: 390, height: 844 };
        isMobile = true;
    } else if (device === "tablet") {
        viewport = { width: 800, height: 1280 };
        isMobile = true;
    }

    // ✅ Set random user-agent
    const uaList = userAgents[device] || userAgents.desktop;
    // Note: We use the same UA for both IPQS test and standard test, however since 
    // the variable is local to each scope we just grab a random one here again.
    const randomUA = uaList[Math.floor(Math.random() * uaList.length)];

    // Get locale settings matching the proxy country
    const localeSettings = getCountryLocale(country);

    const context = await browser.newContext({
        proxy: {
            server: `http://${proxyAddress}`,
            username: SP_USERNAME,
            password: SP_PASSWORD,
        },
        userAgent: randomUA,
        viewport: viewport,
        isMobile: isMobile,
        hasTouch: isMobile, // 🔥 Enables touch events for mobile emulation
        locale: localeSettings.locale,
        timezoneId: localeSettings.timezone,
        extraHTTPHeaders: {
            "Accept-Language": localeSettings.language,
        },
    });

    const page = await context.newPage();

    // ✅ Capture redirects (including intent:// and market:// deep links)
    const redirects = [];
    page.on("request", (request) => {
        if (request.isNavigationRequest()) {
            redirects.push(request.url());
        }
    });

    // 🔥 Intercept intent:// and market:// deep links that Playwright can't navigate
    page.on("response", (response) => {
        const status = response.status();
        const location = response.headers()["location"];
        if (location && (location.startsWith("intent://") || location.startsWith("market://"))) {
            console.log("📲 Intercepted deep link redirect:", location);
            redirects.push(location);

            // Extract Play Store package from intent:// URL
            const packageMatch = location.match(/package=([^;&#]+)/);
            if (packageMatch) {
                const playStoreUrl = `https://play.google.com/store/apps/details?id=${packageMatch[1]}`;
                console.log("🎯 Resolved Play Store URL:", playStoreUrl);
                redirects.push(playStoreUrl);
            }
        }
    });

    // ✅ Test original link
    try {
        await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
    } catch (error) {
        console.log("Navigation error:", error.message);
    }

    // 🔥 Wait extra time for JS-based redirects (meta refresh, setTimeout, etc.)
    try {
        await page.waitForTimeout(3000);
        // Check if page URL changed after the wait
        const currentUrl = page.url();
        if (currentUrl && !redirects.includes(currentUrl)) {
            redirects.push(currentUrl);
        }
    } catch (err) {
        // ignore
    }

    // 🔥 Scan the final page HTML for hidden Play Store / App Store links
    try {
        const pageContent = await page.content();

        // Look for intent:// deep links in page source
        const intentMatches = pageContent.match(/intent:\/\/[^"'\s<>]+/g);
        if (intentMatches) {
            for (const intentUrl of intentMatches) {
                if (!redirects.includes(intentUrl)) {
                    console.log("📲 Found intent URL in page source:", intentUrl);
                    redirects.push(intentUrl);
                    const packageMatch = intentUrl.match(/package=([^;&#]+)/);
                    if (packageMatch) {
                        const playStoreUrl = `https://play.google.com/store/apps/details?id=${packageMatch[1]}`;
                        if (!redirects.includes(playStoreUrl)) {
                            redirects.push(playStoreUrl);
                        }
                    }
                }
            }
        }

        // Look for market:// links in page source
        const marketMatches = pageContent.match(/market:\/\/[^"'\s<>]+/g);
        if (marketMatches) {
            for (const marketUrl of marketMatches) {
                if (!redirects.includes(marketUrl)) {
                    console.log("📲 Found market URL in page source:", marketUrl);
                    redirects.push(marketUrl);
                    const idMatch = marketUrl.match(/id=([^&]+)/);
                    if (idMatch) {
                        const playStoreUrl = `https://play.google.com/store/apps/details?id=${idMatch[1]}`;
                        if (!redirects.includes(playStoreUrl)) {
                            redirects.push(playStoreUrl);
                        }
                    }
                }
            }
        }

        // Look for direct play.google.com or apps.apple.com links in page source
        const storeMatches = pageContent.match(/https?:\/\/(play\.google\.com|apps\.apple\.com)\/[^"'\s<>]+/g);
        if (storeMatches) {
            for (const storeUrl of storeMatches) {
                if (!redirects.includes(storeUrl)) {
                    console.log("🏪 Found store URL in page source:", storeUrl);
                    redirects.push(storeUrl);
                }
            }
        }

        // Look for JS-based redirects (window.location, location.href assignments)
        const jsRedirectMatches = pageContent.match(/(?:window\.location|location\.href)\s*=\s*['"]([^'"]+)['"]/g);
        if (jsRedirectMatches) {
            for (const match of jsRedirectMatches) {
                const urlMatch = match.match(/['"]([^'"]+)['"]/);
                if (urlMatch && !redirects.includes(urlMatch[1])) {
                    console.log("🔗 Found JS redirect in page source:", urlMatch[1]);
                    redirects.push(urlMatch[1]);
                }
            }
        }
    } catch (err) {
        console.log("⚠️ Error scanning page content:", err.message);
    }

    await browser.close();

    return {
        redirects,
        ipInfo,
        ipScoreData,
        usedProxy: `http://${SP_USERNAME}:****@${proxyAddress}`,
        localeSettings: {
            timezone: localeSettings.timezone,
            locale: localeSettings.locale,
            language: localeSettings.language,
        },
    };
};

module.exports = testLinkWithPlaywright;
