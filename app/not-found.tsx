"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Home, AlertTriangle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0A0F1E] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full opacity-20 blur-[120px]" style={{ background: "radial-gradient(circle, #7B2FBE, transparent)" }} />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full opacity-10 blur-[100px]" style={{ background: "radial-gradient(circle, #3b82f6, transparent)" }} />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="text-center relative z-10 max-w-lg mx-auto"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 15 }}
          className="w-24 h-24 mx-auto bg-[#7B2FBE]/10 rounded-3xl flex items-center justify-center mb-8 border border-[#7B2FBE]/30 shadow-[0_0_40px_rgba(123,47,190,0.2)]"
        >
          <AlertTriangle size={40} className="text-[#7B2FBE]" />
        </motion.div>

        <h1 className="text-[100px] md:text-[140px] leading-none font-black text-white tracking-tighter mb-2" style={{ textShadow: "0 10px 30px rgba(123,47,190,0.3)" }}>
          4<span className="text-[#7B2FBE]">0</span>4
        </h1>
        
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-4 tracking-tight">Page Not Found</h2>
        
        <p className="text-slate-400 mb-10 text-sm md:text-base font-medium leading-relaxed max-w-sm mx-auto">
          Oops! The page you are looking for doesn't exist, has been moved, or is temporarily unavailable.
        </p>

        <Link href="/">
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-[#7B2FBE] hover:bg-purple-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-[0_10px_30px_rgba(123,47,190,0.3)]"
          >
            <Home size={18} />
            BACK TO HOME
          </motion.div>
        </Link>
      </motion.div>
    </div>
  );
}
