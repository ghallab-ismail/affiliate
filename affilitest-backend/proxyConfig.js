const config = require("./config.json");

function getProxyConfig(countryCode) {
  const entry = config.find(
    (c) => c.country_iso.toLowerCase() === countryCode.toLowerCase()
  );

  if (!entry) {
    throw new Error(`Unsupported country code: ${countryCode}`);
  }

  const { domain, sticky_port_first, sticky_port_last, country_name } = entry;
  const port =
    Math.floor(Math.random() * (sticky_port_last - sticky_port_first + 1)) +
    sticky_port_first;

  return {
    proxyHost: domain,
    proxyPort: port,
    countryName: country_name,
  };
}

function getAllCountries() {
  return config.map(({ country_iso, country_name }) => ({
    code: country_iso,
    name: country_name,
  }));
}

module.exports = {
  getProxyConfig,
  getAllCountries,
};
