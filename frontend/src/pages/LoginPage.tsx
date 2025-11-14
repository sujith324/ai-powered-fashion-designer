import { FaEnvelope, FaLock, FaEye, FaEyeSlash, FaArrowRight, FaUserPlus, FaStar } from "react-icons/fa";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });
    const [isLoading, setIsLoading] = useState(false);
    

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const response = await fetch("http://127.0.0.1:8000/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: formData.email,
                    password: formData.password
                })
            });

            const data = await response.json();
            setIsLoading(false);

            if (response.ok) {
                alert("Login Successful 🎉");

            
                localStorage.setItem("user", JSON.stringify(data.user));

                navigate("/"); 
            }
            else {
                alert(data.message || "Login failed");
            }

        } catch (error) {
            setIsLoading(false);
            alert("Server error. Try again later.");
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 dark:from-gray-900 dark:via-orange-900/20 dark:to-yellow-900/20 flex items-center justify-center p-4">
            {/* Animated Background Elements */}
            <div className="fixed top-10 left-10 w-20 h-20 bg-orange-300 rounded-full opacity-20 animate-float"></div>
            <div className="fixed top-40 right-20 w-16 h-16 bg-amber-300 rounded-full opacity-30 animate-float" style={{ animationDelay: '2s' }}></div>
            <div className="fixed bottom-20 left-1/4 w-12 h-12 bg-yellow-300 rounded-full opacity-25 animate-float" style={{ animationDelay: '4s' }}></div>

            <div className="w-full max-w-md">
                {/* Card Container */}
                <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg rounded-3xl shadow-2xl border border-white/20 dark:border-gray-700/50 overflow-hidden">
                    {/* Header Section with Gradient */}
                    <div className="bg-gradient-to-r from-orange-500 to-amber-500 p-8 text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-32 h-32 bg-white/10 rounded-full -translate-x-16 -translate-y-16"></div>
                        <div className="absolute bottom-0 right-0 w-24 h-24 bg-white/10 rounded-full translate-x-12 translate-y-12"></div>

                        <div className="relative z-10">
                            <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
                                <FaStar className="text-white text-3xl" />
                            </div>
                            <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
                            <p className="text-orange-100">Sign in to continue your fashion journey</p>
                        </div>
                    </div>

                    {/* Form Section */}
                    <div className="p-8">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Email Field */}
                            <div className="group">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <FaEnvelope className="h-5 w-5 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
                                    </div>
                                    <input
                                        name="email"
                                        type="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        className="w-full pl-10 pr-4 py-3 bg-white/50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-300 backdrop-blur-sm"
                                        placeholder="Enter your email"
                                        required
                                    />
                                </div>
                            </div>

                            {/* Password Field */}
                            <div className="group">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Password
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <FaLock className="h-5 w-5 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
                                    </div>
                                    <input
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        value={formData.password}
                                        onChange={handleChange}
                                        className="w-full pl-10 pr-12 py-3 bg-white/50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-300 backdrop-blur-sm"
                                        placeholder="Enter your password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                    >
                                        {showPassword ? (
                                            <FaEyeSlash className="h-5 w-5 text-gray-400 hover:text-orange-500 transition-colors" />
                                        ) : (
                                            <FaEye className="h-5 w-5 text-gray-400 hover:text-orange-500 transition-colors" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full bg-gradient-to-r from-orange-500 to-amber-500 text-white py-4 px-6 rounded-2xl font-bold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:transform-none disabled:hover:shadow-lg group"
                            >
                                {isLoading ? (
                                    <div className="flex items-center justify-center space-x-2">
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        <span>Signing In...</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-center space-x-2">
                                        <span>Sign In</span>
                                        <FaArrowRight className="group-hover:translate-x-1 transition-transform duration-300" />
                                    </div>
                                )}
                            </button>
                        </form>

                        

                        {/* Register Link */}
                        <div className="text-center mt-8">
                            <p className="text-gray-600 dark:text-gray-400">
                                Don't have an account?{" "}
                                <Link
                                    to="/register"
                                    className="text-orange-500 hover:text-orange-600 font-semibold transition-colors duration-300 flex items-center justify-center space-x-1"
                                >
                                    <span>Create Account</span>
                                    <FaUserPlus className="text-sm" />
                                </Link>
                            </p>
                        </div>
                    </div>
                </div>

                {/* Features List */}
                <div className="mt-6 grid grid-cols-3 gap-4 text-center">
                    {[
                        { text: "Secure", color: "text-green-500" },
                        { text: "Fast", color: "text-blue-500" },
                        { text: "Reliable", color: "text-purple-500" }
                    ].map((feature, index) => (
                        <div key={index} className="text-sm text-gray-500 dark:text-gray-400">
                            <span className={`font-medium ${feature.color}`}>•</span> {feature.text}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}