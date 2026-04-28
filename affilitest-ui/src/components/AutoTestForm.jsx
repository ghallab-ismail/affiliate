import React, { useState, useEffect, useRef } from "react";
import axios from "axios";

const AutoTestForm = () => {
  const [link, setLink] = useState("");
  const [device, setDevice] = useState("android");
  const [country, setCountry] = useState("us");
  const [countries, setCountries] = useState([]);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  const intervalRef = useRef(null);

  useEffect(() => {
    axios
      .get("http://192.168.216.64:5000/api/countries")
      .then((res) => setCountries(res.data))
      .catch((err) => console.error("Failed to fetch countries", err));
  }, []);

  const startTest = () => {
    if (!link) return alert("Please enter a tracking link.");
    setRunning(true);

    intervalRef.current = setInterval(async () => {
      try {
        const response = await axios.post("http://192.168.216.64:5000/api/test-link", {
          link,
          device,
          country,
          resultType: "redirect",
        });
        setResult(response.data);
      } catch (error) {
        console.error("Error during auto test:", error);
      }
    }, 5000); // call every 5 seconds
  };

  const stopTest = () => {
    clearInterval(intervalRef.current);
    setRunning(false);
  };

  return (
    <div className="h-[70vh] p-6 max-w-xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-center">Automated Tracking</h2>

      <input
        type="text"
        placeholder="Enter tracking link"
        value={link}
        onChange={(e) => setLink(e.target.value)}
        className="w-full border rounded px-4 py-2"
      />

      <div className="flex gap-4">
        <div className="w-1/2">
          <label className="block mb-1 font-medium">Device</label>
          <select
            value={device}
            onChange={(e) => setDevice(e.target.value)}
            className="w-full border rounded px-4 py-2"
          >
            <option value="android">Android</option>
            <option value="ios">iOS</option>
            <option value="tablet">Tablet</option>
            <option value="desktop">Desktop</option>
          </select>
        </div>

        <div className="w-1/2">
          <label className="block mb-1 font-medium">Country</label>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="w-full border rounded px-4 py-2"
          >
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!running ? (
        <button
          onClick={startTest}
          className="w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded font-semibold"
        >
          ▶️ Start Auto Test
        </button>
      ) : (
        <button
          onClick={stopTest}
          className="w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded font-semibold"
        >
          ⏹️ Stop Test
        </button>
      )}

      {running && (
        <p className="text-center text-sm text-blue-600">
          Tracking in progress... every 5 seconds
        </p>
      )}

      {result && (
        <div className="mt-6 bg-white shadow-md rounded p-4 space-y-3 text-sm">
          <h3 className="text-lg font-semibold">Last Test Result</h3>
          <ul className="list-disc pl-5 space-y-1 text-gray-700">
            {result.redirects.map((url, index) => (
              <li key={index}>{url}</li>
            ))}
          </ul>
          {result.ipInfo?.proxy?.ip && (
            <p>
              <strong>IP:</strong> {result.ipInfo.proxy.ip}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default AutoTestForm;
