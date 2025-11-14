import { useLocation } from "react-router-dom";
import axios from "axios";
import { useState, useEffect } from "react";

export default function ResultPage() {
    const query = new URLSearchParams(useLocation().search);
    const [isLoading, setIsLoading] = useState(true);
    const [downloadLoading, setDownloadLoading] = useState(false);
    const [imageError, setImageError] = useState(false);

    const final = query.get("final");
    const orig = query.get("orig");

    useEffect(() => {
        // Simulate loading for better UX
        const timer = setTimeout(() => setIsLoading(false), 1000);
        return () => clearTimeout(timer);
    }, []);

    const downloadImage = async () => {
        if (!final) return;

        try {
            setDownloadLoading(true);
            const response = await axios.get(final, {
                responseType: "blob",
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.download = `ai_tryon_${Date.now()}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            // Success feedback
            const btn = document.getElementById("download-btn");
            btn?.classList.add("bg-green-600");
            setTimeout(() => btn?.classList.remove("bg-green-600"), 2000);
        } catch (error) {
            alert("Download failed");
        } finally {
            setDownloadLoading(false);
        }
    };

    const shareImage = async () => {
        if (!final) return;

        try {
            const response = await fetch(final);
            const blob = await response.blob();
            const file = new File([blob], 'ai-tryon.png', { type: 'image/png' });

            if (navigator.share) {
                await navigator.share({
                    title: 'My AI Virtual Try-On',
                    files: [file]
                });
            } else {
                // Fallback: copy to clipboard or show message
                await navigator.clipboard.writeText(final);
                alert('Image link copied to clipboard!');
            }
        } catch (error) {
            console.log('Sharing failed:', error);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-blue-900/20 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600 dark:text-gray-300 text-lg">Loading your results...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-blue-900/20 py-8 px-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8 animate-fade-in">
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
                        🎉 Your AI Try-On Results
                    </h1>
                    <p className="text-gray-600 dark:text-gray-300 text-lg max-w-2xl mx-auto">
                        Compare your original photo with the AI-generated virtual try-on
                    </p>
                </div>

                {/* Results Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                    {/* Original Image Card */}
                    <div className="group animate-slide-in-left">
                        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg rounded-3xl shadow-2xl p-6 border border-white/20 dark:border-gray-700/20 hover:shadow-3xl transition-all duration-500 transform hover:-translate-y-2">
                            <div className="flex items-center justify-center mb-4">
                                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mr-3">
                                    <span className="text-blue-600 dark:text-blue-400 text-lg">📷</span>
                                </div>
                                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                                    Original Image
                                </h2>
                            </div>

                            <div className="relative rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-700 p-2 shadow-inner">
                                {imageError ? (
                                    <div className="w-full h-64 bg-gray-200 dark:bg-gray-600 rounded-xl flex items-center justify-center">
                                        <span className="text-gray-500 dark:text-gray-400">Failed to load image</span>
                                    </div>
                                ) : (
                                    <img
                                        src={orig!}
                                        className="w-full rounded-xl shadow-lg transition-transform duration-300 group-hover:scale-105"
                                        alt="Original photo"
                                        onError={() => setImageError(true)}
                                    />
                                )}
                                <div className="absolute top-4 left-4 bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-semibold shadow-lg">
                                    Original
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Generated Try-On Card */}
                    <div className="group animate-slide-in-right">
                        <div className="bg-gradient-to-br from-white/90 to-blue-50/90 dark:from-gray-800/90 dark:to-blue-900/20 backdrop-blur-lg rounded-3xl shadow-2xl p-6 border-2 border-blue-200/50 dark:border-blue-500/30 hover:shadow-3xl transition-all duration-500 transform hover:-translate-y-2">
                            <div className="flex items-center justify-center mb-4">
                                <div className="w-10 h-10 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center mr-3 shadow-lg">
                                    <span className="text-white text-lg">✨</span>
                                </div>
                                <h2 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
                                    AI Generated Try-On
                                </h2>
                            </div>

                            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-blue-50 to-green-50 dark:from-blue-900/20 dark:to-green-900/20 p-2 shadow-inner">
                                {imageError ? (
                                    <div className="w-full h-64 bg-gray-200 dark:bg-gray-600 rounded-xl flex items-center justify-center">
                                        <span className="text-gray-500 dark:text-gray-400">Failed to load image</span>
                                    </div>
                                ) : (
                                    <img
                                        src={final!}
                                        className="w-full rounded-xl shadow-lg transition-transform duration-300 group-hover:scale-105"
                                        alt="AI generated try-on result"
                                        onError={() => setImageError(true)}
                                    />
                                )}
                                <div className="absolute top-4 left-4 bg-gradient-to-r from-green-500 to-blue-500 text-white px-3 py-1 rounded-full text-sm font-semibold shadow-lg">
                                    AI Generated
                                </div>
                                <div className="absolute top-4 right-4 bg-purple-600 text-white px-2 py-1 rounded-full text-xs font-semibold shadow-lg animate-pulse">
                                    NEW
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="grid grid-cols-2 gap-3 mt-6">
                                <button
                                    id="download-btn"
                                    onClick={downloadImage}
                                    disabled={downloadLoading}
                                    className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 disabled:from-gray-400 disabled:to-gray-500 text-white p-4 rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105 hover:shadow-xl active:scale-95 flex items-center justify-center gap-2 group"
                                >
                                    {downloadLoading ? (
                                        <>
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            Downloading...
                                        </>
                                    ) : (
                                        <>
                                            <span className="text-lg">⬇</span>
                                            Download
                                            <span className="group-hover:animate-bounce">🎯</span>
                                        </>
                                    )}
                                </button>

                                
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats & Additional Actions */}
                <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-lg rounded-2xl shadow-xl p-6 border border-white/20 dark:border-gray-700/20 animate-fade-in-up">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                        <div className="p-4">
                            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                                <span className="text-blue-600 dark:text-blue-400 text-xl">⚡</span>
                            </div>
                            <h3 className="font-semibold text-gray-800 dark:text-white mb-1">AI Powered</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-300">Advanced neural networks</p>
                        </div>

                        <div className="p-4">
                            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                                <span className="text-green-600 dark:text-green-400 text-xl">🎯</span>
                            </div>
                            <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Good Accuracy</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-300">Realistic fitting</p>
                        </div>

                        <div className="p-4">
                            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                                <span className="text-purple-600 dark:text-purple-400 text-xl">🔄</span>
                            </div>
                            <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Try Again</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-300">Generate more looks</p>
                        </div>
                    </div>

                    <div className="text-center mt-6">
                        <button
                            onClick={() => window.history.back()}
                            className="bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white px-8 py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105 hover:shadow-xl inline-flex items-center gap-2"
                        >
                            <span>←</span>
                            Create Another Try-On
                        </button>
                    </div>
                </div>
            </div>

            {/* Custom Animations */}
            <style>{`
                @keyframes fade-in {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes slide-in-left {
                    from { transform: translateX(-50px); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes slide-in-right {
                    from { transform: translateX(50px); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes fade-in-up {
                    from { transform: translateY(30px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .animate-fade-in {
                    animation: fade-in 0.8s ease-out;
                }
                .animate-slide-in-left {
                    animation: slide-in-left 0.8s ease-out;
                }
                .animate-slide-in-right {
                    animation: slide-in-right 0.8s ease-out;
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.8s ease-out 0.3s both;
                }
                .shadow-3xl {
                    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 25px -5px rgba(59, 130, 246, 0.1);
                }
            `}</style>
        </div>
    );
}