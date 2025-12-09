import type {  FormEvent } from "react";
import { useState } from "react";

export default function FeedBack() {
    const FORM_ID = "b13202bf-a61b-4378-af33-8551352bfbb9";

    const [name, setName] = useState("");
    const [contact, setContact] = useState("");
    const [rating, setRating] = useState(5);
    const [comments, setComments] = useState("");
    
    
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [isDark ] = useState(false);

    

    function validate() {
        if (!name.trim()) return "Please enter your name.";
        if (!contact.trim()) return "Please enter a contact number or email.";
        if (rating < 1 || rating > 5) return "Please select a rating between 1 and 5.";
        return null;
    }

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setMessage(null);

        const err = validate();
        if (err) {
            setMessage(err);
            return;
        }

        setSubmitting(true);

        const payload: any = {
            access_key: "b13202bf-a61b-4378-af33-8551352bfbb9", 
            // formId: FORM_ID,
            name: name.trim(),
            contact: contact.trim(),
            rating,
            comments: comments.trim(),
            timestamp: new Date().toISOString(),
        };

        try {
            const key = `feedback_${FORM_ID}_${Date.now()}`;
            localStorage.setItem(key, JSON.stringify(payload));

            const resp = await fetch("https://api.web3forms.com/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!resp.ok) throw new Error("Server returned " + resp.status);

            setMessage("Feedback submitted successfully! Thank you for your input. 🎉");

            setName("");
            setContact("");
            setComments("");

        } catch (err: any) {
            console.error(err);
            setMessage("Failed to send feedback — please try again.");
        } finally {
            setSubmitting(false);
        }
    }


    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-blue-900/20 py-8 px-4">
        
            <div className="max-w-2xl mx-auto p-6">
                <div className={`rounded-3xl shadow-2xl overflow-hidden transition-all duration-300 ${isDark
                    ? 'bg-gradient-to-br from-gray-800 to-purple-800 text-white'
                    : 'bg-gradient-to-br from-white to-cyan-50 text-gray-800'
                    }`}>
                    {/* Header */}
                    <div className={`p-8 text-center border-b ${isDark ? 'border-purple-600' : 'border-cyan-200'
                        }`}>
                        <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-r from-purple-500 to-cyan-500 flex items-center justify-center">
                            <span className="text-2xl">👗</span>
                        </div>
                        <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-500 to-cyan-500 bg-clip-text text-transparent">
                            AI Fashion Design
                        </h2>
                        <p className={`mt-2 ${isDark ? 'text-purple-200' : 'text-cyan-600'}`}>
                            Share your experience with our AI-generated fashion
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="p-8 space-y-6">
                        {/* Name Field */}
                        <div>
                            <label className={`block text-sm font-semibold mb-3 ${isDark ? 'text-purple-200' : 'text-cyan-700'}`}>
                                Your Name
                            </label>
                            <input
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className={`w-full rounded-xl px-4 py-3 transition-all duration-300 border-2 focus:ring-4 ${isDark
                                    ? 'bg-gray-700 border-purple-600 focus:border-cyan-400 focus:ring-cyan-400/20'
                                    : 'bg-white border-cyan-200 focus:border-purple-400 focus:ring-purple-400/20'
                                    }`}
                                placeholder="Enter your full name"
                            />
                        </div>

                        {/* Contact Field */}
                        <div>
                            <label className={`block text-sm font-semibold mb-3 ${isDark ? 'text-purple-200' : 'text-cyan-700'}`}>
                                Contact Number
                            </label>
                            <input
                                value={contact}
                                onChange={(e) => setContact(e.target.value)}
                                className={`w-full rounded-xl px-4 py-3 transition-all duration-300 border-2 focus:ring-4 ${isDark
                                    ? 'bg-gray-700 border-purple-600 focus:border-cyan-400 focus:ring-cyan-400/20'
                                    : 'bg-white border-cyan-200 focus:border-purple-400 focus:ring-purple-400/20'
                                    }`}
                                placeholder="+91 98XXXXXX"
                            />
                        </div>

                        {/* Rating Field */}
                        <div>
                            <label className={`block text-sm font-semibold mb-3 ${isDark ? 'text-purple-200' : 'text-cyan-700'}`}>
                                Your Rating
                            </label>
                            <div className="flex items-center space-x-3">
                                {[1, 2, 3, 4, 5].map((val) => (
                                    <button
                                        type="button"
                                        key={val}
                                        onClick={() => setRating(val)}
                                        aria-label={`${val} star`}
                                        className={`flex-1 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${val <= rating
                                            ? 'bg-gradient-to-r from-yellow-400 to-orange-400 text-white shadow-lg'
                                            : isDark
                                                ? 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                                                : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                                            }`}
                                    >
                                        <span className="text-lg">★</span>
                                    </button>
                                ))}
                            </div>
                            <div className={`text-center mt-2 text-sm font-medium ${isDark ? 'text-yellow-300' : 'text-orange-500'
                                }`}>
                                {rating} out of 5 stars
                            </div>
                        </div>

                        {/* Comments Field */}
                        <div>
                            <label className={`block text-sm font-semibold mb-3 ${isDark ? 'text-purple-200' : 'text-cyan-700'}`}>
                                Your Comments
                            </label>
                            <textarea
                                value={comments}
                                onChange={(e) => setComments(e.target.value)}
                                rows={4}
                                className={`w-full rounded-xl px-4 py-3 transition-all duration-300 border-2 focus:ring-4 resize-none ${isDark
                                    ? 'bg-gray-700 border-purple-600 focus:border-cyan-400 focus:ring-cyan-400/20'
                                    : 'bg-white border-cyan-200 focus:border-purple-400 focus:ring-purple-400/20'
                                    }`}
                                placeholder="Tell us about your experience with the AI-generated fashion design..."
                            />
                        </div>


                        {/* Submit Button */}
                        <div className="pt-4">
                            <button
                                disabled={submitting}
                                className={`w-full py-4 rounded-xl font-bold text-lg transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:transform-none ${submitting
                                    ? 'bg-gradient-to-r from-gray-400 to-gray-600'
                                    : 'bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 shadow-lg hover:shadow-xl'
                                    } text-white`}
                            >
                                {submitting ? (
                                    <span className="flex items-center justify-center">
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                                        Submitting...
                                    </span>
                                ) : (
                                    "Send Your Feedback 🚀"
                                )}
                            </button>
                        </div>

                        {/* Message */}
                        {message && (
                            <div className={`text-center p-4 rounded-xl transition-all duration-300 ${message.includes("Thank you") || message.includes("successfully")
                                ? isDark
                                    ? 'bg-green-900/30 text-green-300 border border-green-600'
                                    : 'bg-green-100 text-green-700 border border-green-300'
                                : isDark
                                    ? 'bg-red-900/30 text-red-300 border border-red-600'
                                    : 'bg-red-100 text-red-700 border border-red-300'
                                }`}>
                                {message}
                            </div>
                        )}
                    </form>

                    {/* Footer */}
                    <div className={`p-6 text-center border-t ${isDark ? 'border-purple-600 text-purple-300' : 'border-cyan-200 text-cyan-600'
                        }`}>
                        <p className="text-sm">
                            Your feedback helps us improve AI fashion generation
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}