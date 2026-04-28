import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Link,

  useNavigate,
} from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";

import TestForm from "./components/TestForm";
import AutoTest from "./components/AutoTest";
import OfferDetails from "./components/OfferDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import { Person } from "@mui/icons-material"; // Import Person icon


function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem("token"));
  const [user, setUser] = useState(null);

  const fetchUser = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const res = await axios.get("http://localhost:5000/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log("Fetched user:", res.data); // DEBUG
      setUser(res.data);
    } catch (err) {
      console.error("Failed to fetch user", err);
      if (err.response && err.response.status === 401) {
        handleLogout();
      }
      // Optional: logout if token invalid
    }
  };

  useEffect(() => {
    let interval;
    if (isAuthenticated) {
      fetchUser();
      // Poll every 5 seconds
      interval = setInterval(() => {
        fetchUser();
      }, 5000);
    } else {
      setUser(null);
    }
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  // Check for out of credits
  useEffect(() => {
    if (user && user.credits === 0) {
      // Simple alerting for now, could be a toast
      // We check if it WAS > 0 previously to avoid spamming on load, 
      // but simpler: just show a visual indicator or rely on the UI '0 Credits' being red/prominent.
      // For now, let's just make the credit badge turn RED when 0.
    }
  }, [user]);



  // Prevent right-click context menu
  // useEffect(() => {
  //   // Block right-click
  //   const handleContextMenu = (e) => {
  //     e.preventDefault();
  //   };

  //   // Block key shortcuts
  //   const handleKeyDown = (e) => {
  //     // Block F12
  //     if (e.key === 'F12') {
  //       e.preventDefault();
  //     }

  //     // Block Ctrl+Shift+I / Ctrl+Shift+C / Ctrl+Shift+J
  //     if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'C' || e.key === 'J' || e.key === 'i' || e.key === 'c' || e.key === 'j')) {
  //       e.preventDefault();
  //     }

  //     // Block Ctrl+U (View Source)
  //     if (e.ctrlKey && (e.key === 'U' || e.key === 'u')) {
  //       e.preventDefault();
  //     }
  //   };

  //   document.addEventListener('contextmenu', handleContextMenu);
  //   document.addEventListener('keydown', handleKeyDown);

  //   return () => {
  //     document.removeEventListener('contextmenu', handleContextMenu);
  //     document.removeEventListener('keydown', handleKeyDown);
  //   };
  // }, []);

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem("token");
      setIsAuthenticated(!!token);
    };

    window.addEventListener("storage", checkAuth); // when token changes in other tabs

    return () => window.removeEventListener("storage", checkAuth);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setIsAuthenticated(false);
  };

  return (
    <Router>
      <div className="min-h-screen bg-slate-900 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-purple-900 to-slate-900 text-white font-sans selection:bg-purple-500 selection:text-white">

        {/* Navbar */}
        {isAuthenticated && (
          <nav className="glass sticky top-4 mx-auto max-w-6xl rounded-2xl z-50 mb-12 mt-4">
            <div className="px-6 py-4 flex justify-between items-center">
              <div className="flex items-center gap-8">
                <Link to="/" className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
                  AffiliTest
                </Link>
                <div className="flex gap-1 bg-white/5 p-1 rounded-lg border border-white/10">
                  <Link
                    to="/"
                    className="px-4 py-1.5 rounded-md text-sm font-medium transition-all hover:bg-white/10 hover:text-white text-gray-300"
                  >
                    Manual
                  </Link>
                  <Link
                    to="/autotest"
                    className="px-4 py-1.5 rounded-md text-sm font-medium transition-all hover:bg-white/10 hover:text-white text-gray-300"
                  >
                    Auto
                  </Link>
                </div>
              </div>

              <div className="flex items-center gap-4">
                {/* Credits */}
                {user && (
                  <>
                    {/* User Identity */}
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
                      <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-full p-1 shadow-lg">
                        <Person style={{ fontSize: 16 }} className="text-white" />
                      </div>
                      <span className="text-sm font-medium text-slate-300 max-w-[150px] truncate" title={user.email}>
                        {user.email.split('@')[0]}
                      </span>
                    </div>

                    <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full backdrop-blur-sm border transition-colors duration-500 ${user.credits > 0
                      ? "bg-slate-800/50 border-slate-700/50"
                      : "bg-red-500/20 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.5)]"
                      }`}>
                      <span className={`w-2 h-2 rounded-full animate-pulse ${user.credits > 0 ? "bg-green-400" : "bg-red-500"}`}></span>
                      <span className={`text-sm font-medium ${user.credits > 0 ? "text-gray-200" : "text-red-200 font-bold"}`}>
                        {user.credits} Credits
                      </span>
                    </div>
                  </>
                )}

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  className="px-4 py-1.5 rounded-lg text-sm font-bold bg-white/10 text-white hover:bg-red-500/20 hover:text-red-400 border border-white/10 transition-all"
                >
                  Logout
                </button>
              </div>
            </div>
          </nav>
        )}

        {/* Routes */}
        <Routes>
          <Route path="/login" element={<Login setIsAuthenticated={setIsAuthenticated} />} />
          <Route path="/register" element={<Register />} />


          {isAuthenticated ? (
            <>
              <Route path="/" element={<TestForm onTestComplete={fetchUser} />} />
              <Route path="/autotest" element={<AutoTest />} />

              <Route path="/autotests/:offerId" element={<OfferDetails />} />
            </>
          ) : (
            <Route path="*" element={<Navigate to="/login" replace />} />
          )}
        </Routes>

        {/* Footer */}
        <div className="mt-12 pb-8 text-center text-gray-500 text-sm">
          <p>
            <a
              href="https://www.instagram.com/ghallab_ismail/"
              className="hover:text-blue-400 transition-colors"
            >
              © 2025 GHALLAB ISMAIL. All rights reserved.
            </a>
          </p>
        </div>
      </div>
    </Router>
  );
}

export default App;
