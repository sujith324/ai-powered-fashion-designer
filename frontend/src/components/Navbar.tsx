import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import {
    FaSun,
    FaMoon,
    FaHome,
    FaUser,
    FaUserPlus,
    FaMagic,
    FaGem,
    FaPalette
} from "react-icons/fa";
import { useEffect, useState } from "react";

export default function Navbar() {
    const { theme, toggleTheme } = useTheme();
    const location = useLocation();
    const navigate = useNavigate();

    const [isScrolled, setIsScrolled] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isLoggedIn, setIsLoggedIn] = useState(false);

    // Detect login from localStorage
    useEffect(() => {
        const user = localStorage.getItem("user");
        setIsLoggedIn(!!user);
    }, [location.pathname]);


    // Logout function
    const handleLogout = () => {
        localStorage.removeItem("user");
        setIsLoggedIn(false);
        navigate("/login");
    };

    // Scroll effect
    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 10);
        };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Nav items based on login status
    const navItems = [
        { path: "/", label: "Home", icon: FaHome },
        isLoggedIn && { path: "/generate", label: "Virtual Try-On", icon: FaMagic },
        !isLoggedIn && { path: "/login", label: "Login", icon: FaUser },
        !isLoggedIn && { path: "/register", label: "Register", icon: FaUserPlus },
    ].filter(Boolean) as { path: string; label: string; icon: any }[];

    const isActive = (path: string) => location.pathname === path;

    return (
        <>
            <nav className={`
                fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-in-out
                ${isScrolled
                    ? "bg-white/95 dark:bg-gray-900/95 backdrop-blur-lg shadow-xl py-2"
                    : "bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-900 dark:to-purple-900/30 py-4 shadow-lg"
                }
            `}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center">

                        {/* Logo */}
                        <Link to="/" className="flex items-center space-x-3 group">
                            <div className="relative">
                                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center transform group-hover:scale-110 group-hover:rotate-12 transition-all duration-300 shadow-lg">
                                    <FaPalette className="text-white text-xl" />
                                </div>
                                <div className="absolute -top-1 -right-1">
                                    <FaGem className="text-yellow-400 text-xs animate-pulse" />
                                </div>
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                                    AI Fashion Designer
                                </h1>
                            </div>
                        </Link>

                        {/* Desktop Navigation */}
                        <div className="hidden md:flex items-center space-x-1">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.path}
                                        to={item.path}
                                        className={`
                                            relative flex items-center space-x-2 px-4 py-3 rounded-xl font-medium transition-all duration-300 ease-out
                                            ${isActive(item.path)
                                                ? "text-white bg-gradient-to-r from-purple-500 to-pink-500 shadow-lg shadow-purple-500/25 transform scale-105"
                                                : "text-gray-700 dark:text-gray-300 hover:bg-white/50 dark:hover:bg-gray-800/50 hover:text-purple-600 dark:hover:text-purple-400 hover:shadow-md"
                                            }
                                            group
                                        `}
                                    >
                                        <Icon className={`transition-transform duration-300 ${isActive(item.path) ? "scale-110" : "group-hover:scale-110"
                                            }`} />
                                        <span>{item.label}</span>

                                        {!isActive(item.path) && (
                                            <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 opacity-0 group-hover:opacity-10 transition-opacity duration-300" />
                                        )}
                                    </Link>
                                );
                            })}

                            {/* Logout Button (Desktop) */}
                            {isLoggedIn && (
                                <button
                                    onClick={handleLogout}
                                    className="
                                        ml-2 px-4 py-3 rounded-xl font-medium text-white
                                        bg-gradient-to-r from-red-500 to-orange-500 
                                        shadow-lg shadow-red-500/20
                                        hover:scale-105 transition-all duration-300
                                    "
                                >
                                    Logout
                                </button>
                            )}

                            {/* Theme Toggle */}
                            <button
                                onClick={toggleTheme}
                                className="
                                    p-3 rounded-xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm
                                    border border-gray-200 dark:border-gray-700
                                    hover:shadow-lg hover:scale-105 transform transition-all duration-300
                                    group relative overflow-hidden
                                "
                            >
                                <div className="relative z-10">
                                    {theme === "light" ? (
                                        <FaMoon className="text-purple-600 group-hover:text-purple-700 transition-colors duration-300" />
                                    ) : (
                                        <FaSun className="text-yellow-400 group-hover:text-yellow-300 transition-colors duration-300" />
                                    )}
                                </div>
                                <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 opacity-0 group-hover:opacity-10 transition-opacity duration-300" />
                            </button>
                        </div>

                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className="md:hidden p-3 rounded-xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all duration-300"
                        >
                            <div className="w-6 h-6 flex flex-col justify-center space-y-1">
                                <span className={`w-full h-0.5 bg-gray-700 dark:bg-gray-300 rounded transform transition-all duration-300 ${isMobileMenuOpen ? "rotate-45 translate-y-1.5" : ""}`} />
                                <span className={`w-full h-0.5 bg-gray-700 dark:bg-gray-300 rounded transition-all duration-300 ${isMobileMenuOpen ? "opacity-0" : "opacity-100"}`} />
                                <span className={`w-full h-0.5 bg-gray-700 dark:bg-gray-300 rounded transform transition-all duration-300 ${isMobileMenuOpen ? "-rotate-45 -translate-y-1.5" : ""}`} />
                            </div>
                        </button>
                    </div>
                </div>

                {/* Mobile Navigation */}
                <div className={`
                    md:hidden absolute top-full left-0 right-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur-lg border-t border-gray-200 dark:border-gray-800
                    transform transition-all duration-300 ease-in-out overflow-hidden
                    ${isMobileMenuOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"}
                `}>
                    <div className="px-4 py-3 space-y-2">

                        {/* Mobile Nav Items */}
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className={`
                                        flex items-center space-x-3 px-4 py-3 rounded-xl font-medium transition-all duration-300
                                        ${isActive(item.path)
                                            ? "text-white bg-gradient-to-r from-purple-500 to-pink-500 shadow-lg"
                                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                                        }
                                    `}
                                >
                                    <Icon className={isActive(item.path) ? "scale-110" : ""} />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}

                        {/* Mobile Logout Button */}
                        {isLoggedIn && (
                            <button
                                onClick={() => {
                                    setIsMobileMenuOpen(false);
                                    handleLogout();
                                }}
                                className="flex items-center space-x-3 w-full px-4 py-3 
                                rounded-xl bg-red-500 text-white font-medium shadow-md"
                            >
                                <span>Logout</span>
                            </button>
                        )}
                    </div>
                </div>
            </nav>

            <div className="h-20" />
        </>
    );
}
