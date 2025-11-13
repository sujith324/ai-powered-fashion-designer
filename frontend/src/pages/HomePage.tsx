import { FaMagic, FaUpload, FaStar, FaRocket, FaShieldAlt, FaPalette, FaRegSmile, FaGem } from "react-icons/fa";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

export default function HomePage() {
    const [currentFeature, setCurrentFeature] = useState(0);
    const [isVisible, setIsVisible] = useState(false);

    const features = [
        {
            icon: FaMagic,
            title: "AI-Powered Try-On",
            description: "Experience realistic virtual fitting with advanced AI technology"
        },
        {
            icon: FaUpload,
            title: "Easy Upload",
            description: "Simply upload your photo and let our AI work its magic"
        },
        {
            icon: FaPalette,
            title: "Style Recommendations",
            description: "Get personalized fashion suggestions based on your preferences"
        },
        {
            icon: FaShieldAlt,
            title: "Privacy First",
            description: "Your photos are secure and never stored on our servers"
        }
    ];

    useEffect(() => {
        setIsVisible(true);
        const interval = setInterval(() => {
            setCurrentFeature((prev) => (prev + 1) % features.length);
        }, 3000);
        return () => clearInterval(interval);
    }, []);

    const stats = [
        { number: "50K+", label: "Happy Users" },
        { number: "100K+", label: "Virtual Try-Ons" },
        { number: "10K+", label: "Fashion Items" },
        { number: "89%", label: "Accuracy Rate" }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-purple-900/20">
            {/* Hero Section */}
            <section className="relative pt-20 pb-32 px-4 sm:px-6 lg:px-8 overflow-hidden">
                {/* Animated Background Elements */}
                <div className="absolute top-10 left-10 w-20 h-20 bg-purple-300 rounded-full opacity-20 animate-float"></div>
                <div className="absolute top-40 right-20 w-16 h-16 bg-pink-300 rounded-full opacity-30 animate-float" style={{ animationDelay: '2s' }}></div>
                <div className="absolute bottom-20 left-1/4 w-12 h-12 bg-blue-300 rounded-full opacity-25 animate-float" style={{ animationDelay: '4s' }}></div>

                <div className="max-w-7xl mx-auto">
                    <div className={`transform transition-all duration-1000 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                        {/* Premium Badge */}
                        <div className="flex justify-center mb-8">
                            <div className="flex items-center space-x-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-full shadow-lg">
                                <FaGem className="text-yellow-300 animate-pulse" />
                                <span className="font-bold text-sm">PREMIUM AI FASHION EXPERIENCE</span>
                                <FaGem className="text-yellow-300 animate-pulse" />
                            </div>
                        </div>

                        <h1 className="text-5xl md:text-7xl font-bold text-center mb-6">
                            <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                                AI Virtual
                            </span>
                            <br />
                            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                Try-On
                            </span>
                        </h1>

                        <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto mb-8 leading-relaxed">
                            Revolutionize your fashion experience with our cutting-edge AI technology.
                            <span className="font-semibold text-purple-600 dark:text-purple-400"> Upload your photo</span> and
                            instantly try on thousands of outfits with unparalleled realism.
                        </p>

                        {/* CTA Buttons */}
                        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
                            <Link
                                to="/generate"
                                className="group relative bg-gradient-to-r from-purple-500 to-pink-500 text-white px-8 py-4 rounded-2xl font-bold text-lg shadow-2xl hover:shadow-purple-500/25 transform hover:scale-105 transition-all duration-300"
                            >
                                <span className="flex items-center space-x-2">
                                    <FaRocket className="group-hover:rotate-12 transition-transform duration-300" />
                                    <span>Start Virtual Try-On</span>
                                </span>
                                <div className="absolute inset-0 rounded-2xl bg-white opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
                            </Link>

                            <button className="group border-2 border-purple-500 text-purple-600 dark:text-purple-400 dark:border-purple-400 px-8 py-4 rounded-2xl font-bold text-lg hover:bg-purple-50 dark:hover:bg-purple-900/20 transform hover:scale-105 transition-all duration-300">
                                <span className="flex items-center space-x-2">
                                    <FaStar className="text-yellow-500 group-hover:animate-spin" />
                                    <span>Watch Demo</span>
                                </span>
                            </button>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
                            {stats.map((stat, index) => (
                                <div
                                    key={index}
                                    className="text-center p-6 bg-white/50 dark:bg-gray-800/50 rounded-2xl backdrop-blur-sm border border-gray-200 dark:border-gray-700 hover:shadow-lg transform hover:scale-105 transition-all duration-300"
                                >
                                    <div className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                                        {stat.number}
                                    </div>
                                    <div className="text-gray-600 dark:text-gray-300 text-sm font-medium">
                                        {stat.label}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-20 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-4xl md:text-5xl font-bold mb-4">
                            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                Why Choose Us?
                            </span>
                        </h2>
                        <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                            Experience the future of fashion with our premium AI-powered features
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {features.map((feature, index) => {
                            const Icon = feature.icon;
                            return (
                                <div
                                    key={index}
                                    className={`group relative p-8 rounded-3xl shadow-xl border transition-all duration-500
    ${currentFeature === index
                                            ? "scale-110 shadow-purple-500/50 border-purple-400 dark:border-purple-500"
                                            : "hover:scale-105"
                                        }
  `}
                                >

                                    {/* Hover Effect */}
                                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-3xl opacity-0 group-hover:opacity-5 transition-opacity duration-300"></div>

                                    {/* Icon */}
                                    <div className="relative z-10">
                                        <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mb-6 group-hover:rotate-12 transition-transform duration-300">
                                            <Icon className="text-white text-2xl" />
                                        </div>

                                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                                            {feature.title}
                                        </h3>

                                        <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                                            {feature.description}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* How It Works Section */}
            <section className="py-20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-4xl md:text-5xl font-bold mb-4">
                            <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                                How It Works
                            </span>
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                        {[
                            { step: "01", title: "Upload Photo", description: "Upload a clear full-body photo", icon: FaUpload },
                            { step: "02", title: "Choose Outfits", description: "Browse thousands of fashion items", icon: FaPalette },
                            { step: "03", title: "See Magic", description: "Instantly see yourself in new outfits", icon: FaRegSmile }
                        ].map((step, index) => {
                            const Icon = step.icon;
                            return (
                                <div key={index} className="relative text-center group">
                                    {/* Connecting Line */}
                                    {index < 2 && (
                                        <div className="hidden md:block absolute top-12 left-1/2 w-full h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 transform translate-x-1/2 z-0"></div>
                                    )}

                                    <div className="relative z-10 bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-300 border border-gray-200 dark:border-gray-700">
                                        <div className="w-20 h-20 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                                            <Icon className="text-white text-2xl" />
                                        </div>

                                        <div className="absolute -top-3 -right-3 w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                                            {step.step}
                                        </div>

                                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                                            {step.title}
                                        </h3>

                                        <p className="text-gray-600 dark:text-gray-300">
                                            {step.description}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Final CTA Section */}
            <section className="py-20 bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
                    <h2 className="text-4xl md:text-5xl font-bold mb-6">
                        Ready to Transform Your Style?
                    </h2>

                    <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
                        Join thousands of fashion enthusiasts who are already experiencing the future of virtual try-ons.
                    </p>

                    <Link
                        to="/generate"
                        className="inline-flex items-center space-x-3 bg-white text-purple-600 px-10 py-5 rounded-2xl font-bold text-lg shadow-2xl hover:scale-105 transform transition-all duration-300 hover:shadow-2xl"
                    >
                        <FaMagic className="animate-pulse" />
                        <span>Start Your Fashion Journey</span>
                    </Link>

                    <p className="mt-6 text-purple-100 text-sm">
                        No credit card required • Free to try • Instant results
                    </p>
                </div>
            </section>
        </div>
    );
}