import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Add, Delete, Visibility } from "@mui/icons-material";

const devices = [
  { label: "Android", value: "android" },
  { label: "iOS", value: "ios" },
  { label: "Tablet", value: "tablet" },
  { label: "Desktop", value: "desktop" },
];

const AutoTest = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [offers, setOffers] = useState([]);
  const [countries, setCountries] = useState([]);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [device, setDevice] = useState("android");
  const [country, setCountry] = useState("us");
  const [interval, setInterval] = useState(5);

  const [nameError, setNameError] = useState("");
  const [linkError, setLinkError] = useState("");

  const [filterName, setFilterName] = useState("");
  const [filterDevice, setFilterDevice] = useState("");
  const [filterCountry, setFilterCountry] = useState("");
  const [successToastOpen, setSuccessToastOpen] = useState(false);
  const [errorToastOpen, setErrorToastOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const showErrorToast = (msg) => {
    setErrorMessage(msg);
    setErrorToastOpen(true);
    setTimeout(() => setErrorToastOpen(false), 4000);
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      axios
        .get("http://localhost:5000/api/offers", {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((res) => {
          setOffers(res.data);
        })
        .catch((err) => console.error("Failed to fetch offers", err));
    }
  }, []);

  useEffect(() => {
    axios
      .get("http://localhost:5000/api/countries")
      .then((res) => setCountries(res.data))
      .catch((err) => console.error("Failed to fetch countries", err));
  }, []);

  const validateLink = (url) => {
    return url.startsWith("http://") || url.startsWith("https://");
  };

  const handleAddOffer = async () => {
    let hasError = false;

    if (!name.trim()) {
      setNameError("Name is required.");
      hasError = true;
    } else {
      setNameError("");
    }

    if (!validateLink(link)) {
      setLinkError("Please enter a valid link starting with http:// or https://");
      hasError = true;
    } else {
      setLinkError("");
    }

    if (hasError) return;

    const newOffer = {
      name,
      link,
      device,
      country,
      interval,
      status: "active",
    };

    setSaving(true);
    setOpen(false);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/offers",
        newOffer,
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      setOffers((prev) => [...prev, response.data]);
      setName("");
      setLink("");
      setDevice("android");
      setCountry("us");
      setInterval(5);
      setSuccessToastOpen(true);
      setTimeout(() => setSuccessToastOpen(false), 3000);
    } catch (err) {
      console.error("Error creating offer", err);
      showErrorToast("Failed to create offer.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOffer = async (id) => {
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/api/offers/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOffers((prev) => prev.filter((o) => o._id !== id));
    } catch (err) {
      console.error("Error deleting offer", err);
      showErrorToast("Failed to delete offer.");
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const newStatus = currentStatus === "active" ? "inactive" : "active";
      const token = localStorage.getItem("token");
      const res = await axios.patch(
        `http://localhost:5000/api/offers/${id}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setOffers((prev) =>
        prev.map((offer) =>
          offer._id === id ? { ...offer, status: res.data.status } : offer
        )
      );
    } catch (err) {
      console.error("Failed to update status", err);
      // 🔥 Reset toggle if failed (e.g. insufficient credits)
      setOffers((prev) =>
        prev.map((offer) =>
          offer._id === id ? { ...offer, status: currentStatus } : offer
        )
      );

      // Show error toast if available
      if (err.response && err.response.status === 403) {
        showErrorToast("❌ Cannot activate offer: Insufficient Credits!");
      } else {
        showErrorToast("Something went wrong. Please try again.");
      }
    }
  };

  const filteredOffers = offers.filter((offer) => {
    return (
      (!filterName || offer.name.toLowerCase().includes(filterName.toLowerCase())) &&
      (!filterDevice || offer.device === filterDevice) &&
      (!filterCountry || offer.country === filterCountry)
    );
  });

  const inputClass = "w-full bg-slate-900/50 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all";
  const labelClass = "block mb-2 text-sm font-medium text-slate-400 ml-1";

  return (
    <div className="max-w-6xl mx-auto px-4 pb-12">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-extrabold text-white tracking-tight">AutoTests</h2>
        <button
          onClick={() => setOpen(true)}
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold py-2.5 px-6 rounded-xl shadow-lg shadow-blue-500/20 transition-all transform hover:scale-105 active:scale-95 flex items-center gap-2"
        >
          <Add fontSize="small" />
          Add Offer
        </button>
      </div>

      {/* Offers Table */}
      {/* ... Filters skipped for brevity in replacement ... */}
      <div className="glass-card p-6 rounded-2xl mb-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className={labelClass}>Search Name</label>
          <input
            type="text"
            placeholder="Filter by name..."
            value={filterName}
            onChange={(e) => setFilterName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Device</label>
          <div className="relative">
            <select
              value={filterDevice}
              onChange={(e) => setFilterDevice(e.target.value)}
              className={`${inputClass} appearance-none cursor-pointer`}
            >
              <option value="" className="bg-slate-900">All Devices</option>
              {devices.map((d) => (
                <option key={d.value} value={d.value} className="bg-slate-900">{d.label}</option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
          </div>
        </div>
        <div>
          <label className={labelClass}>Country</label>
          <div className="relative">
            <select
              value={filterCountry}
              onChange={(e) => setFilterCountry(e.target.value)}
              className={`${inputClass} appearance-none cursor-pointer`}
            >
              <option value="" className="bg-slate-900">All Countries</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code} className="bg-slate-900">{c.name}</option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-white/5">
                <th className="p-4 font-semibold text-slate-300 text-sm uppercase tracking-wider">Name</th>
                <th className="p-4 font-semibold text-slate-300 text-sm uppercase tracking-wider">Device</th>
                <th className="p-4 font-semibold text-slate-300 text-sm uppercase tracking-wider">Country</th>
                <th className="p-4 font-semibold text-slate-300 text-sm uppercase tracking-wider">Interval</th>
                <th className="p-4 font-semibold text-slate-300 text-sm uppercase tracking-wider">Status</th>
                <th className="p-4 font-semibold text-slate-300 text-sm uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredOffers.length > 0 ? (
                filteredOffers.map((offer) => (
                  <tr key={offer._id} className="hover:bg-white/5 transition-colors">
                    <td className="p-4 font-medium text-white">{offer.name}</td>
                    <td className="p-4 text-slate-300 capitalize">{offer.device}</td>
                    <td className="p-4 text-slate-300 uppercase">{offer.country}</td>
                    <td className="p-4 text-slate-300">{offer.interval}m</td>
                    <td className="p-4">
                      <button
                        onClick={() => handleToggleStatus(offer._id, offer.status)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${offer.status === 'active' ? 'bg-green-500' : 'bg-slate-700'
                          }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${offer.status === 'active' ? 'translate-x-6' : 'translate-x-1'
                            }`}
                        />
                      </button>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => navigate(`/autotests/${offer._id}`)}
                          className="p-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-colors"
                          title="View Details"
                        >
                          <Visibility fontSize="small" />
                        </button>
                        <button
                          onClick={() => handleDeleteOffer(offer._id)}
                          className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                          title="Delete"
                        >
                          <Delete fontSize="small" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-500">
                    No offers found matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="glass-card w-full max-w-md p-8 rounded-3xl relative animate-scale-up">
            <h3 className="text-2xl font-bold text-white mb-6">Add New Offer</h3>

            <div className="space-y-5">
              <div>
                <label className={labelClass}>Offer Name</label>
                <input
                  type="text"
                  placeholder="e.g. My Campaign 1"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameError) setNameError("");
                  }}
                  className={`${inputClass} ${nameError ? 'border-red-500/50' : ''}`}
                />
                {nameError && <p className="text-red-400 text-xs mt-1 ml-1">{nameError}</p>}
              </div>

              <div>
                <label className={labelClass}>Tracking Link</label>
                <input
                  type="text"
                  placeholder="https://..."
                  value={link}
                  onChange={(e) => {
                    setLink(e.target.value);
                    if (linkError) setLinkError("");
                  }}
                  className={`${inputClass} ${linkError ? 'border-red-500/50' : ''}`}
                />
                {linkError && <p className="text-red-400 text-xs mt-1 ml-1">{linkError}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Device</label>
                  <div className="relative">
                    <select
                      value={device}
                      onChange={(e) => setDevice(e.target.value)}
                      className={`${inputClass} appearance-none cursor-pointer`}
                    >
                      {devices.map((d) => (
                        <option key={d.value} value={d.value} className="bg-slate-900">{d.label}</option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Country</label>
                  <div className="relative">
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className={`${inputClass} appearance-none cursor-pointer`}
                    >
                      {countries.map((c) => (
                        <option key={c.code} value={c.code} className="bg-slate-900">{c.name}</option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                  </div>
                </div>
              </div>

              <div>
                <label className={labelClass}>Run Every (minutes)</label>
                <input
                  type="number"
                  min="1"
                  value={interval}
                  onChange={(e) => setInterval(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setOpen(false)}
                className="flex-1 py-3 rounded-xl font-semibold bg-white/5 hover:bg-white/10 text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddOffer}
                disabled={saving}
                className="flex-1 py-3 rounded-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? "Saving..." : "Save Offer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Toast Notification */}
      {successToastOpen && (
        <div className="fixed bottom-8 right-8 bg-green-500 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-2 animate-fade-in z-50">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          <span className="font-semibold">Offer saved successfully!</span>
        </div>
      )}

      {/* Error Toast Notification */}
      {errorToastOpen && (
        <div className="fixed bottom-8 right-8 bg-red-500 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-2 animate-fade-in z-50">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          <span className="font-semibold">{errorMessage}</span>
        </div>
      )}

      {/* Modern Loading Overlay for Creation */}
      {saving && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-slate-900/80 backdrop-blur-md animate-fade-in">
          <div className="relative">
            {/* Spinner */}
            <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
            {/* Inner dot */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
          </div>
          <h3 className="mt-6 text-xl font-bold text-white tracking-wide animate-pulse">Testing Request...</h3>
          <p className="mt-2 text-slate-400 text-sm">Validating link and checking proxy...</p>
        </div>
      )}
    </div>
  );
};

export default AutoTest;
