import React from "react";
import { CheckCircle } from "@mui/icons-material";

const TopUpModal = ({ onClose }) => {
    const tiers = [
        {
            name: "Starter",
            scans: "50 Scans",
            price: "$9.99",
            features: ["Basic Proxy Access", "Email Support"],
            recommended: false,
        },
        {
            name: "Pro",
            scans: "200 Scans",
            price: "$29.99",
            features: ["Premium Residential Proxies", "Priority Support", "Faster Speeds"],
            recommended: true,
        },
        {
            name: "Enterprise",
            scans: "Unlimited",
            price: "$99.99",
            features: ["Dedicated IPs", "24/7 Support", "API Access"],
            recommended: false,
        },
    ];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="relative w-full max-w-4xl bg-white/10 border border-white/20 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-md flex flex-col md:flex-row animate-scale-up">

                {/* Decorative Gradient Blob */}
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-purple-500/20 via-transparent to-blue-500/20 pointer-events-none" />

                <div className="relative z-10 w-full p-8 md:p-10 text-white">
                    <div className="text-center mb-10">
                        <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 mb-2">
                            Out of Credits?
                        </h2>
                        <p className="text-gray-300 text-lg">
                            Unlock more power to continue testing your links seamlessly.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {tiers.map((tier) => (
                            <div
                                key={tier.name}
                                className={`relative p-6 rounded-xl border transition-all duration-300 transform hover:-translate-y-2 cursor-pointer ${tier.recommended
                                        ? "bg-gradient-to-b from-blue-600/20 to-purple-600/20 border-blue-400/50 shadow-lg shadow-blue-500/20 ring-1 ring-blue-400"
                                        : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/30"
                                    }`}
                            >
                                {tier.recommended && (
                                    <div className="absolute top-0 transform -translate-y-1/2 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-500 to-purple-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
                                        Recommended
                                    </div>
                                )}

                                <h3 className="text-xl font-bold mb-2">{tier.name}</h3>
                                <div className="text-3xl font-bold mb-4">{tier.price}</div>
                                <p className="text-sm text-gray-400 mb-6">{tier.scans}</p>

                                <ul className="space-y-3 mb-8 text-sm text-gray-300">
                                    {tier.features.map((feature, idx) => (
                                        <li key={idx} className="flex items-center gap-2">
                                            <CheckCircle className={`w-4 h-4 ${tier.recommended ? 'text-blue-400' : 'text-gray-500'}`} fontSize="small" />
                                            {feature}
                                        </li>
                                    ))}
                                </ul>

                                <button
                                    className={`w-full py-2.5 rounded-lg font-bold transition-all ${tier.recommended
                                            ? "bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-lg"
                                            : "bg-white/10 hover:bg-white/20 text-white"
                                        }`}
                                    onClick={() => alert(`Redirecting to payment for ${tier.name}...`)}
                                >
                                    Choose Plan
                                </button>
                            </div>
                        ))}
                    </div>

                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                    >
                        ✕
                    </button>

                    <div className="mt-8 text-center">
                        <button
                            onClick={onClose}
                            className="text-gray-400 hover:text-white text-sm underline decoration-gray-500 hover:decoration-white transition-all">
                            No thanks, I'll come back later
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TopUpModal;
