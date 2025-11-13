import { FaArrowUp, FaGem } from "react-icons/fa";
import { useState, useEffect } from "react";

export default function Footer() {
    const [isVisible, setIsVisible] = useState(false);
    const year = new Date().getFullYear();

    useEffect(() => {
        const toggleVisibility = () => {
            setIsVisible(window.scrollY > 250);
        };
        window.addEventListener("scroll", toggleVisibility);
        return () => window.removeEventListener("scroll", toggleVisibility);
    }, []);

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return (
        <>
            {/* Scroll-to-top button */}
            {isVisible && (
                <button
                    onClick={scrollToTop}
                    className="fixed bottom-6 right-6 z-50 p-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full shadow-xl hover:scale-110 transition-all duration-300"
                >
                    <FaArrowUp />
                </button>
            )}

            {/* Footer */}
            <footer className="mt-10 bg-gradient-to-r from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 border-t border-gray-200 dark:border-gray-700 py-1">

                {/* Animated thin top border */}
                <div className="h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent animate-pulse"></div>

                <div className="max-w-6xl mx-auto text-center py-6 px-4">

                    {/* Premium badge */}
                    <div className="flex justify-center mb-3">
                        <div className="flex items-center space-x-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-2 rounded-full shadow-lg">
                            <FaGem className="text-yellow-300 animate-pulse" />
                            <span className="font-semibold text-sm"> © {year} AI-Based Fashion Designer</span>
                            <FaGem className="text-yellow-300 animate-pulse" />
                        </div>
                    </div>

                    

                </div>
            </footer>
        </>
    );
}
