import React, { useState, useEffect } from "react";
import axios from "axios";
import { Delete, Link as LinkIcon, Public, Dns, ContentCopy, CheckCircle, Close } from "@mui/icons-material";
import copyIcon from "../assets/copyIcon.png";
import TopUpModal from "./TopUpModal";

const TestForm = ({ onTestComplete }) => {
  const [loading, setLoading] = useState(false);
  const [link, setLink] = useState("");
  const [device, setDevice] = useState("android");
  const [country, setCountry] = useState("us");
  const [countries, setCountries] = useState([]);
  const [result, setResult] = useState(null);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [showTopUpModal, setShowTopUpModal] = useState(false);

  useEffect(() => {
    axios
      .get("http://localhost:5000/api/countries")
      .then((res) => setCountries(res.data))
      .catch((err) => console.error("Failed to fetch countries", err));
  }, []);

  const validateLink = (value) => {
    return value.startsWith("http://") || value.startsWith("https://");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateLink(link)) {
      setLinkError("Please enter a valid URL starting with http:// or https://");
      return;
    }

    setLinkError("");
    setLoading(true);
    try {
      const response = await axios.post(
        "http://localhost:5000/api/test-link",
        { link, device, country, resultType: "redirect" },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      setResult(response.data);
      if (typeof onTestComplete === 'function') {
        onTestComplete();
      }
    } catch (error) {
      console.error("Error:", error);
      if (error.response && error.response.status === 403 && error.response.data.error && error.response.data.error.includes("Insufficient credits")) {
        setShowTopUpModal(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="h-[70vh] flex items-center justify-center p-4">
        <form
          onSubmit={handleSubmit}
          className="glass-card p-10 w-full max-w-2xl rounded-3xl relative overflow-hidden"
        >
          {/* Decorative elements */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full bg-gradient-to-b from-blue-500/5 to-transparent pointer-events-none"></div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 blur-[100px] -z-10 rounded-full pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 blur-[100px] -z-10 rounded-full pointer-events-none"></div>

          <h1 className="text-4xl font-extrabold text-center mb-2 text-white tracking-tight drop-shadow-sm">
            Test Tracking Link
          </h1>
          <p className="text-center text-slate-400 mb-8 text-sm">
            Enter your affiliate link below to verify redirects and proxy health.
          </p>

          <div className="space-y-6">
            <div className="relative group">
              <input
                type="text"
                placeholder="Enter your tracking link"
                value={link}
                onChange={(e) => {
                  setLink(e.target.value);
                  if (linkError) setLinkError("");
                }}
                className={`w-full bg-white/5 border border-white/10 rounded-xl px-5 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${linkError ? "border-red-500/50" : "group-hover:border-white/20"}`}
                required
              />
              {linkError && (
                <p className="absolute -bottom-6 left-0 text-red-400 text-sm">{linkError}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-400 ml-1">Device</label>
                <div className="relative">
                  <select
                    value={device}
                    onChange={(e) => setDevice(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 appearance-none cursor-pointer"
                  >
                    <option value="android" className="bg-slate-800">Android</option>
                    <option value="ios" className="bg-slate-800">iOS</option>
                    <option value="tablet" className="bg-slate-800">Tablet</option>
                    <option value="desktop" className="bg-slate-800">Desktop</option>
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                    ▼
                  </div>
                </div>
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-400 ml-1">Country</label>
                <div className="relative">
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 appearance-none cursor-pointer"
                  >
                    {countries.length === 0 ? (
                      <option className="bg-slate-800">Loading...</option>
                    ) : (
                      countries.map((c) => (
                        <option key={c.code} value={c.code} className="bg-slate-800">
                          {c.name}
                        </option>
                      ))
                    )}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                    ▼
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={linkError || loading}
              className={`w-full font-bold py-3.5 px-6 rounded-xl shadow-lg transform transition-all duration-200 mt-4 active:scale-95 ${linkError
                ? "bg-gray-600/50 text-gray-400 cursor-not-allowed"
                : "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white hover:shadow-blue-500/25"
                }`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Testing Link...
                </span>
              ) : "Start Test"}
            </button>

            {loading && (
              <div className="text-center text-xs text-blue-300/80 animate-pulse mt-2">
                Processing via high-quality residential proxies...
              </div>
            )}
          </div>
        </form>
      </div>

      {result && !showSidebar && (
        <div className="fixed bottom-6 right-6 z-50">
          <button
            onClick={() => setShowSidebar(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded shadow-md font-semibold"
          >
            View Results
          </button>
        </div>
      )}

      {/* Overlay */}
      {result && showSidebar && (
        <div
          className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm z-40"
          onClick={() => setShowSidebar(false)}
        ></div>
      )}

      {/* Sidebar */}
      {result && (
        <div
          className={`fixed top-0 right-0 h-full w-[450px] bg-slate-900/95 backdrop-blur-xl border-l border-white/10 shadow-2xl z-50 transform transition-transform duration-300 ${showSidebar ? "translate-x-0" : "translate-x-full"
            }`}
        >
          {/* Sidebar Header */}
          <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <span className="w-1.5 h-6 bg-green-500 rounded-full"></span>
              Test Results
            </h2>
            <button
              onClick={() => setShowSidebar(false)}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Close fontSize="medium" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto h-[calc(100%-80px)] space-y-8">
            {/* Redirects */}
            <div>
              <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                <LinkIcon fontSize="small" className="text-blue-400" /> Redirect Chain
              </h3>
              <div className="space-y-3 relative">
                {/* Vertical line connector */}
                <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-slate-800 -z-10"></div>

                {result.redirects.map((url, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <div className="w-6 h-6 rounded-full bg-slate-900 border border-slate-700 flex-shrink-0 flex items-center justify-center text-xs text-slate-400 font-mono mt-0.5 shadow-lg">
                      {index + 1}
                    </div>
                    <div className="bg-slate-800/50 border border-white/5 p-3 rounded-xl flex-1 min-w-0 hover:bg-slate-800/80 transition-colors group">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm text-slate-300 break-all font-mono leading-relaxed">{url}</p>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(url);
                            setCopiedIndex(index);
                            setTimeout(() => setCopiedIndex(null), 2000);
                          }}
                          className={`p-1.5 rounded-lg transition-all flex-shrink-0 ${copiedIndex === index ? "bg-green-500/20 text-green-400" : "bg-white/5 text-slate-500 hover:text-white"
                            }`}
                          title="Copy Link"
                        >
                          {copiedIndex === index ? <CheckCircle style={{ fontSize: 16 }} /> : <ContentCopy style={{ fontSize: 16 }} />}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-white/5 my-4"></div>

            {/* Proxy Info */}
            <div className="grid gap-4">
              {result?.ipInfo?.proxy?.ip && (
                <div className="glass-card bg-white/5 p-5 rounded-xl border border-white/10">
                  <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Public fontSize="small" className="text-purple-400" /> Proxy Info
                  </h3>
                  <div className="flex justify-between items-center border-b border-white/5 pb-2 mb-2">
                    <span className="text-slate-400 text-sm">IP Address</span>
                    <span className="text-white font-mono">{result.ipInfo.proxy.ip}</span>
                  </div>
                  {result.ipInfo.country && (
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 text-sm">Location</span>
                      <span className="text-white flex items-center gap-2">
                        {result.ipInfo.country.name} <span className="text-xs bg-slate-700 px-1.5 py-0.5 rounded text-slate-300">{result.ipInfo.country.code}</span>
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Locale & Timezone Info */}
              {result?.localeSettings && (
                <div className="glass-card bg-white/5 p-5 rounded-xl border border-white/10">
                  <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <span style={{ fontSize: 18, lineHeight: 1 }}>🕐</span> Locale &amp; Timezone
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                      <span className="text-slate-400 text-sm">Timezone</span>
                      <span className="text-emerald-400 font-mono text-sm font-semibold">{result.localeSettings.timezone}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                      <span className="text-slate-400 text-sm">Locale</span>
                      <span className="text-white font-mono text-sm">{result.localeSettings.locale}</span>
                    </div>
                    <div className="flex justify-between items-start pt-1">
                      <span className="text-slate-400 text-sm flex-shrink-0">Accept-Language</span>
                      <span className="text-slate-300 text-xs text-right max-w-[60%] break-all font-mono">{result.localeSettings.language}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Health Score */}
              {result?.ipScoreData && (
                <div className="glass-card bg-white/5 p-5 rounded-xl border border-white/10">
                  <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Dns fontSize="small" className="text-emerald-400" /> Health Score
                  </h3>

                  {/* Fraud Score Display */}
                  <div className="flex items-center justify-between mb-4 bg-slate-800/50 p-3 rounded-lg border border-white/5">
                    <span className="text-slate-300 font-medium">Fraud Score</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-xl font-bold ${result.ipScoreData?.fraud_score >= 75 ? "text-red-500" :
                          result.ipScoreData?.fraud_score >= 50 ? "text-orange-500" :
                            "text-emerald-500"
                        }`}>
                        {result.ipScoreData?.fraud_score ?? 0}
                      </span>
                      <span className="text-xs text-slate-500">/ 100</span>
                    </div>
                  </div>

                  {/* Connection Flags */}
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className={`flex items-center justify-between p-2 rounded border ${result.ipScoreData?.proxy ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-white/5 border-white/5 text-slate-400'}`}>
                      <span className="text-xs font-semibold">Proxy</span>
                      <span className="text-xs">{result.ipScoreData?.proxy ? "Detected" : "Clean"}</span>
                    </div>
                    <div className={`flex items-center justify-between p-2 rounded border ${result.ipScoreData?.vpn ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-white/5 border-white/5 text-slate-400'}`}>
                      <span className="text-xs font-semibold">VPN</span>
                      <span className="text-xs">{result.ipScoreData?.vpn ? "Detected" : "Clean"}</span>
                    </div>
                    <div className={`flex items-center justify-between p-2 rounded border ${result.ipScoreData?.tor ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-white/5 border-white/5 text-slate-400'}`}>
                      <span className="text-xs font-semibold">Tor</span>
                      <span className="text-xs">{result.ipScoreData?.tor ? "Detected" : "Clean"}</span>
                    </div>
                    <div className={`flex items-center justify-between p-2 rounded border ${result.ipScoreData?.is_crawler ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-white/5 border-white/5 text-slate-400'}`}>
                      <span className="text-xs font-semibold">Crawler</span>
                      <span className="text-xs">{result.ipScoreData?.is_crawler ? "Yes" : "No"}</span>
                    </div>
                  </div>

                  {/* Organization Info */}
                  {result.ipScoreData?.organization && (
                    <div className="flex justify-between items-center text-sm border-t border-white/5 pt-3">
                      <span className="text-slate-400">Organization</span>
                      <span className="text-white text-right max-w-[60%] truncate" title={result.ipScoreData.organization}>
                        {result.ipScoreData.organization}
                      </span>
                    </div>
                  )}
                  {result.ipScoreData?.ISP && (
                    <div className="flex justify-between items-center text-sm mt-2">
                      <span className="text-slate-400">ISP</span>
                      <span className="text-white text-right max-w-[60%] truncate" title={result.ipScoreData.ISP}>
                        {result.ipScoreData.ISP}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {showTopUpModal && <TopUpModal onClose={() => setShowTopUpModal(false)} />}
    </>
  );
};

export default TestForm;
