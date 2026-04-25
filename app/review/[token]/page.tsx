"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Star, CheckCircle, MessageSquare, ArrowRight } from "lucide-react";

export default function ReviewPage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;

  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) return setError("Please select a star rating.");
    
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/submit-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, rating, comment }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit review.");
      
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-8 md:p-12 rounded-3xl shadow-xl max-w-md w-full text-center"
        >
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Thank You!</h1>
          <p className="text-gray-500 mb-8">Your feedback has been received and helps us improve our service.</p>
          <button 
            onClick={() => router.push("/")}
            className="w-full py-4 bg-[#7B2FBE] text-white font-bold rounded-xl hover:bg-purple-700 transition-colors shadow-lg shadow-purple-100"
          >
            Back to Homepage
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Logo */}
        <div className="text-center mb-8">
          <span className="font-black text-3xl tracking-tight" style={{ fontFamily: "Arial Black, sans-serif", color: "#7B2FBE" }}>PCFIX</span>
          <p className="text-xs font-bold tracking-[0.4em] text-gray-400 uppercase mt-1">IT Solutions</p>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100"
        >
          <h2 className="text-xl font-bold text-gray-900 mb-1">Rate Your Experience</h2>
          <p className="text-sm text-gray-400 mb-8">How would you describe our service?</p>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Stars */}
            <div className="flex justify-center gap-3">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHover(star)}
                  onMouseLeave={() => setHover(0)}
                  className="transition-transform active:scale-90"
                >
                  <Star 
                    size={40} 
                    className={`${
                      (hover || rating) >= star 
                        ? "fill-yellow-400 text-yellow-400" 
                        : "text-gray-200"
                    } transition-colors`}
                  />
                </button>
              ))}
            </div>

            {/* Comment */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Your Comments (Optional)</label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What did you like or what can we improve?"
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl p-4 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-[#7B2FBE] transition-all resize-none h-32"
              />
            </div>

            {error && (
              <p className="text-red-500 text-sm text-center font-medium">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#7B2FBE] text-white font-bold rounded-2xl hover:bg-purple-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-100 disabled:opacity-50"
            >
              {loading ? "Submitting..." : (
                <>
                  Submit Review <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
