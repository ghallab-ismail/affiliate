import React, { useState, useEffect } from "react";
import Box from "@mui/material/Box"; // Keeping basic layout if needed, but mostly using div
import { Delete, Link as LinkIcon, Public, Dns, ContentCopy, CheckCircle } from "@mui/icons-material";
import axios from "axios";
import { useParams, Link } from "react-router-dom";
const CopyButton = ({ text }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className={`p-1.5 rounded-lg transition-all ${copied ? "bg-green-500/20 text-green-400" : "hover:bg-white/10 text-slate-500 hover:text-white"
        }`}
      title={copied ? "Copied!" : "Copy URL"}
    >
      {copied ? <CheckCircle style={{ fontSize: 14 }} /> : <ContentCopy style={{ fontSize: 14 }} />}
    </button>
  );
};

const OfferDetails = () => {
  const { offerId } = useParams();
  const [results, setResults] = useState([]);
  const [refreshFlag, setRefreshFlag] = useState(false);

  useEffect(() => {
    if (!offerId) return;

    const fetchResults = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`http://localhost:5000/api/results/offer/${offerId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setResults(res.data);
      } catch (err) {
        console.error("Failed to fetch test results:", err);
      }
    };

    fetchResults();

    // Poll for new results every 3 seconds
    const interval = setInterval(fetchResults, 3000);

    return () => clearInterval(interval);
  }, [offerId, refreshFlag]);

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/results/${id}`);
      setRefreshFlag((prev) => !prev);
    } catch (err) {
      console.error("Failed to delete test result:", err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pb-12">
      <div className="flex items-center gap-4 mb-8">
        <Link to="/autotest" className="text-slate-400 hover:text-white transition-colors">
          ← Back to AutoTests
        </Link>
      </div>

      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-extrabold text-white tracking-tight">Offer Details</h2>
        <div className="px-4 py-2 bg-slate-800/50 rounded-full border border-slate-700/50 text-slate-300 text-sm font-medium">
          Offer ID: {offerId}
        </div>
      </div>

      <h3 className="text-xl font-bold text-slate-300 mb-6 flex items-center gap-2">
        <span className="w-2 h-6 bg-blue-500 rounded-full"></span>
        Test History
      </h3>

      {results.length === 0 ? (
        <div className="glass-card p-12 text-center rounded-2xl">
          <div className="bg-slate-800/50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Dns className="text-slate-600" fontSize="large" />
          </div>
          <p className="text-slate-500 text-lg">No test results found for this offer yet.</p>
          <p className="text-slate-600 text-sm mt-2">Wait for the next automated interval or checking your configuration.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {results.map((result) => (
            <div key={result._id} className="glass-card rounded-2xl overflow-hidden group">
              {/* Header */}
              <div className="p-5 flex justify-between items-center bg-white/5 border-b border-white/5">
                <div className="flex items-center gap-4">
                  <div className="text-sm font-mono text-slate-400">
                    {new Date(result.timestamp).toLocaleString()}
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-bold ${result.redirects?.length > 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {result.redirects?.length || 0} Redirects
                  </div>
                </div>

                <button
                  onClick={() => handleDelete(result._id)}
                  className="p-2 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-colors"
                >
                  <Delete fontSize="small" />
                </button>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Redirects Chain */}
                <div>
                  <h4 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <LinkIcon fontSize="small" className="text-blue-400" /> Redirect Chain
                  </h4>
                  <div className="space-y-3 relative">
                    {/* Vertical line connector */}
                    <div className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-slate-800 -z-10"></div>

                    {result.redirects?.map((url, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <div className="w-5 h-5 rounded-full bg-slate-900 border border-slate-700 flex-shrink-0 flex items-center justify-center text-[10px] text-slate-400 font-mono mt-0.5">
                          {i + 1}
                        </div>
                        <div className="bg-slate-900/50 border border-white/5 p-2 rounded-lg flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 w-full">
                            <p className="text-xs text-slate-300 truncate font-mono" title={url}>{url}</p>
                            <CopyButton text={url} />
                          </div>
                        </div>
                      </div>
                    ))}
                    {(!result.redirects || result.redirects.length === 0) && (
                      <div className="text-slate-500 text-sm italic pl-8">No redirects recorded.</div>
                    )}
                  </div>
                </div>

                {/* Info Column */}
                <div className="space-y-6">
                  {/* Proxy Info */}
                  <div>
                    <h4 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <Public fontSize="small" className="text-purple-400" /> Proxy Info
                    </h4>
                    <div className="bg-slate-900/50 border border-white/5 rounded-xl p-4 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-500 text-sm">IP Address</span>
                        <span className="text-white font-mono text-sm">{result.ipInfo?.proxy?.ip || "Unknown"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 text-sm">Location</span>
                        <span className="text-white text-sm">
                          {result.ipInfo?.country?.name || "-"}
                          {result.ipInfo?.country?.code && <span className="ml-1 opacity-50">({result.ipInfo.country.code})</span>}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Score */}
                  {result.ipScoreHTML && (
                    <div>
                      <h4 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4">Health Score</h4>
                      <div
                        className="bg-slate-900/50 border border-white/5 rounded-xl p-4 text-sm text-slate-300 [&_b]:text-white [&_span]:font-bold"
                        dangerouslySetInnerHTML={{ __html: result.ipScoreHTML }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OfferDetails;
