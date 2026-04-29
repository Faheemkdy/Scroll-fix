"use client";

import { motion } from "framer-motion";
import { Phone, ArrowRight, Zap } from "lucide-react";

export default function FinalCTA() {
  return (
    <section className="relative z-10 rounded-t-[3rem] -mt-12 py-24 px-4 overflow-hidden shadow-[0_-20px_40px_rgba(0,0,0,0.1)]">
      {/* Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#7B2FBE] via-[#9b4de0] to-[#4c1d95]" />
      
      {/* Animated Waves / Abstract Shapes */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <motion.div
          animate={{ 
            scale: [1, 1.2, 1],
            rotate: [0, 5, 0],
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
          className="absolute -top-1/2 -left-1/4 w-[150%] h-[200%] border-[40px] border-white/10 rounded-[40%] rotate-12"
        />
      </div>

      <div className="max-w-5xl mx-auto relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="bg-white/10 backdrop-blur-2xl border border-white/20 p-12 md:p-20 rounded-[3rem] shadow-2xl"
        >
          <div className="inline-flex items-center gap-2 bg-white/20 px-5 py-2 rounded-full text-white text-xs font-black tracking-widest uppercase mb-8">
            <Zap size={14} className="fill-current" /> READY TO REPAIR?
          </div>
          
          <h2 className="text-4xl md:text-7xl font-black text-white leading-none mb-8 tracking-tighter">
            Don't Wait. <br />
            Get Your Fix <span className="text-purple-200">Today.</span>
          </h2>
          
          <p className="text-purple-100 text-lg md:text-xl font-medium mb-12 max-w-2xl mx-auto opacity-80">
            Join 1000+ happy customers in Malappuram who trust PCFix for fast, reliable, and premium IT services.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
            <motion.a
              href="#booking-section"
              onClick={(e) => {
                e.preventDefault();
                document.querySelector("#booking-section")?.scrollIntoView({ behavior: "smooth" });
              }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-full sm:w-auto px-12 py-5 bg-white text-[#7B2FBE] font-black text-sm rounded-2xl shadow-xl shadow-black/10 flex items-center justify-center gap-3"
            >
              BOOK A SERVICE <ArrowRight size={18} />
            </motion.a>
            <motion.a
              href="tel:+918086326001"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-full sm:w-auto px-12 py-5 bg-transparent border-2 border-white/30 text-white font-black text-sm rounded-2xl hover:bg-white/10 transition-colors flex items-center justify-center gap-3"
            >
              <Phone size={18} /> CALL US NOW
            </motion.a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
