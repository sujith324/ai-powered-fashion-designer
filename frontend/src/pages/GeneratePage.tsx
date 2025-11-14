import { useState, useRef } from "react";
import axios from "axios";
import Loader from "../components/Loader";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

export default function GeneratePage() {
    const [preview, setPreview] = useState<string | null>(null);
    const [userImage, setUserImage] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [options, setOptions] = useState({
        gender: "men",
        style: "t-shirt",
        fabric: "cotton",
        color: "blue",
        background: "studio",
    });

    // Color mapping for visual feedback
    const colorMap: { [key: string]: string } = {
        red: "bg-red-500 border-red-300",
        blue: "bg-blue-500 border-blue-300",
        black: "bg-black border-gray-700",
        white: "bg-white border-gray-300",
        green: "bg-green-500 border-green-300",
        yellow: "bg-yellow-400 border-yellow-300",
        "navy blue": "bg-blue-800 border-blue-600",
        "sky blue": "bg-sky-400 border-sky-300",
        maroon: "bg-red-800 border-red-600",
        purple: "bg-purple-500 border-purple-300",
        pink: "bg-pink-500 border-pink-300",
        orange: "bg-orange-500 border-orange-300",
        brown: "bg-amber-800 border-amber-600",
        grey: "bg-gray-500 border-gray-400",
        olive: "bg-lime-700 border-lime-600",
        beige: "bg-amber-100 border-amber-300",
        cream: "bg-rose-50 border-rose-200",
        gold: "bg-yellow-300 border-yellow-400",
        silver: "bg-gray-300 border-gray-400",
        turquoise: "bg-teal-400 border-teal-300",
    };

    const uploadImage = (file: File) => {
        setUserImage(file);
        setPreview(URL.createObjectURL(file));
    };

    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setOptions({ ...options, [e.target.name]: e.target.value });
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].type.startsWith("image/")) {
            uploadImage(files[0]);
        }
    };

    const generateImage = async () => {
        if (!userImage) {
            // Shake animation for error
            const button = document.getElementById("generate-btn");
            button?.classList.add("animate-shake");
            setTimeout(() => button?.classList.remove("animate-shake"), 500);
            return;
        }

        const form = new FormData();
        form.append("user_image", userImage);
        form.append("gender", options.gender);
        form.append("style", options.style);
        form.append("fabric", options.fabric);
        form.append("color", options.color);
        form.append("background", options.background);

        try {
            setLoading(true);
            const res = await axios.post("http://127.0.0.1:8000/generate", form, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            const full = `http://127.0.0.1:8000/${res.data.final_result}`;
            const original = `http://127.0.0.1:8000/${res.data.user_image}`;

            navigate(`/result?final=${encodeURIComponent(full)}&orig=${encodeURIComponent(original)}`);
        } catch (err) {
            alert("Try-on failed!");
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-gray-900 dark:via-blue-900/20 dark:to-purple-900/20 p-6"
        >
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-8"
                >
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
                        AI Virtual Try-On
                    </h1>
                    <p className="text-gray-600 dark:text-gray-300 text-lg">
                        Upload your photo and try different outfits instantly
                    </p>
                </motion.div>

                {/* Main Card */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg rounded-3xl shadow-2xl p-6 border border-white/20 dark:border-gray-700/20"
                >
                    {/* Options Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                        <motion.div whileHover={{ scale: 1.02 }} className="space-y-2">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                👤 Gender
                            </label>
                            <select
                                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                                name="gender"
                                onChange={handleChange}
                                value={options.gender}
                            >
                                <option value="men">Men</option>
                                <option value="women">Women</option>
                                <option value="kids">Kids</option>
                            </select>
                        </motion.div>

                        <motion.div whileHover={{ scale: 1.02 }} className="space-y-2">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                👗 Style
                            </label>
                            <select
                                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                                name="style"
                                onChange={handleChange}
                                value={options.style}
                            >
                                <optgroup label="Men" className="text-gray-900 dark:text-gray-300">
                                    <option value="t-shirt">T-Shirt</option>
                                    <option value="shirt">Shirt</option>
                                    <option value="hoodie">Hoodie</option>
                                    <option value="kurta">Kurta</option>
                                    <option value="formal shirt">Formal Shirt</option>
                                    <option value="blazer">Blazer</option>
                                    <option value="sherwani">Sherwani</option>
                                    <option value="denim jacket">Denim Jacket</option>
                                    <option value="pathani suit">Pathani Suit</option>
                                    <option value="suit">Suit</option>
                                </optgroup>

                                <optgroup label="Women" className="text-gray-900 dark:text-gray-300">
                                    <option value="saree">Saree</option>
                                    <option value="salwar kameez">Salwar Kameez</option>
                                    <option value="kurti">Kurti</option>
                                    <option value="gown">Gown</option>
                                    <option value="lehenga">Lehenga</option>
                                </optgroup>

                                <optgroup label="Kids" className="text-gray-900 dark:text-gray-300">
                                    <option value="kids t-shirt">Kids T-Shirt</option>
                                    <option value="kids frock">Kids Frock</option>
                                    <option value="kids ethnic wear">Kids Ethnic Wear</option>
                                    <option value="kids hoodie">Kids Hoodie</option>
                                    <option value="kids party wear">Kids Party Wear</option>
                                </optgroup>
                            </select>
                        </motion.div>

                        <motion.div whileHover={{ scale: 1.02 }} className="space-y-2">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                🧵 Fabric
                            </label>
                            <select
                                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200"
                                name="fabric"
                                onChange={handleChange}
                                value={options.fabric}
                            >
                                <option value="cotton">Cotton</option>
                                <option value="silk">Silk</option>
                                <option value="denim">Denim</option>
                                <option value="linen">Linen</option>
                                <option value="wool">Wool</option>
                            </select>
                        </motion.div>

                        <motion.div whileHover={{ scale: 1.02 }} className="space-y-2">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                🎨 Color
                            </label>
                            <div className="flex gap-2 items-center">
                                <select
                                    className="flex-1 p-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200"
                                    name="color"
                                    onChange={handleChange}
                                    value={options.color}
                                >
                                    {Object.keys(colorMap).map(color => (
                                        <option key={color} value={color}>
                                            {color.charAt(0).toUpperCase() + color.slice(1)}
                                        </option>
                                    ))}
                                </select>
                                <div className={`w-8 h-8 rounded-full border-2 ${colorMap[options.color]} shadow-sm`} />
                            </div>
                        </motion.div>

                        <motion.div whileHover={{ scale: 1.02 }} className="space-y-2">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                🖼️ Background
                            </label>
                            <select
                                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
                                name="background"
                                onChange={handleChange}
                                value={options.background}
                            >
                                <option value="studio">Studio</option>
                                <option value="runway">Runway</option>
                                <option value="street fashion">Street Fashion</option>
                                <option value="garden">Garden</option>
                            </select>
                        </motion.div>
                    </div>

                    {/* Upload Section */}
                    <motion.div
                        className={`mt-8 p-8 border-2 border-dashed rounded-2xl text-center transition-all duration-300 ${isDragging
                                ? "border-blue-400 bg-blue-50/50 dark:bg-blue-900/20"
                                : "border-gray-300 dark:border-gray-600 bg-gray-50/50 dark:bg-gray-700/50"
                            }`}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                    >
                        <input
                            type="file"
                            ref={fileInputRef}
                            accept="image/*"
                            onChange={(e) => e.target.files && uploadImage(e.target.files[0])}
                            className="hidden"
                        />

                        <motion.div
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="cursor-pointer"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <div className="text-6xl mb-4">📸</div>
                            <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-2">
                                Upload Your Photo
                            </h3>
                            <p className="text-gray-500 dark:text-gray-400 mb-4">
                                Drag & drop or click to upload
                            </p>
                            <button className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:shadow-xl">
                                Choose File
                            </button>
                        </motion.div>
                    </motion.div>

                    {/* Preview */}
                    <AnimatePresence>
                        {preview && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                className="mt-6 text-center"
                            >
                                <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-4">
                                    Preview
                                </h3>
                                <motion.img
                                    src={preview}
                                    className="w-64 h-64 object-cover rounded-2xl shadow-2xl mx-auto border-4 border-white dark:border-gray-600"
                                    whileHover={{ scale: 1.05 }}
                                    transition={{ type: "spring", stiffness: 300 }}
                                />
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Generate Button */}
                    <motion.button
                        id="generate-btn"
                        className={`w-full mt-8 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white p-4 rounded-2xl font-bold text-lg shadow-2xl transition-all duration-300 transform hover:scale-105 ${loading ? "opacity-50 cursor-not-allowed" : ""
                            }`}
                        onClick={generateImage}
                        disabled={loading}
                        whileHover={{ scale: loading ? 1 : 1.02 }}
                        whileTap={{ scale: loading ? 1 : 0.98 }}
                    >
                        {loading ? (
                            <div className="flex items-center justify-center gap-3">
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Generating Your Try-On...
                            </div>
                        ) : (
                            "✨ Generate AI Try-On"
                        )}
                    </motion.button>
                </motion.div>

                {loading && <Loader />}
            </div>

            
        </motion.div>
    );
}