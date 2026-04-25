"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";

export default function Hero3D() {
  const containerRef = useRef<HTMLDivElement>(null);

  const scrollTo = (href: string) => {
    const target = document.querySelector(href);
    if (target) {
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.pageYOffset - 80,
        behavior: "smooth",
      });
    }
  };

  return (
    <section
      className="relative min-h-[100svh] bg-white overflow-hidden flex items-center pt-24 pb-32 md:pb-20"
      id="home"
      ref={containerRef}
    >
      {/* Static Background Decorative Elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 -left-20 w-[600px] h-[600px] bg-purple-50 rounded-full blur-[120px] opacity-60" />
        <div className="absolute bottom-1/4 -right-20 w-[500px] h-[500px] bg-indigo-50 rounded-full blur-[120px] opacity-40" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center w-full">

        {/* ── Left: Text ── */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="flex flex-col items-start text-left pt-10 lg:pt-0"
        >
          <h1
            className="leading-none uppercase font-black mb-8"
            style={{
              fontFamily: "'Montserrat', sans-serif",
              fontSize: "clamp(2.5rem, 8vw, 85px)",
              letterSpacing: "-0.04em",
              color: "#0F172A",
              lineHeight: 0.95,
            }}
          >
            PREMIUM <br />
            <span className="text-[#7B2FBE]">TECH CARE</span> <br />
            FOR YOUR GEAR
          </h1>

          <p className="text-gray-500 text-base md:text-xl font-medium mb-12 max-w-lg leading-relaxed">
            Fast, reliable, and expert computer repair & sales in Malappuram. We handle everything from screen replacements to networking solutions.
          </p>

          <div className="flex flex-wrap gap-4">
            <motion.button
              onClick={() => scrollTo("#booking-section")}
              whileHover={{ scale: 1.05, boxShadow: "0 20px 40px rgba(123,47,190,0.25)" }}
              whileTap={{ scale: 0.95 }}
              className="px-8 md:px-10 py-4 md:py-5 bg-[#7B2FBE] text-white font-black text-xs md:text-sm rounded-2xl flex items-center gap-3 transition-all shadow-xl shadow-purple-100"
            >
              BOOK NOW <ArrowRight size={18} />
            </motion.button>

            <motion.a
              href="tel:+918086326001"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-8 md:px-10 py-4 md:py-5 border-2 border-gray-200 text-gray-900 font-black text-xs md:text-sm rounded-2xl hover:border-[#7B2FBE] hover:text-[#7B2FBE] transition-all flex items-center justify-center"
            >
              GET IN TOUCH
            </motion.a>
          </div>
        </motion.div>

        {/* ── Right: Static Tech Image ── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="relative hidden lg:flex items-center justify-center"
        >
          <div className="relative z-10">
            <div className="absolute inset-0 bg-purple-400/10 blur-[120px] rounded-full -z-10" />
            <img
              src="/hero-3d.png"
              alt="PCFix IT Solutions - Tech Composition"
              className="w-full h-auto max-w-[560px] mix-blend-multiply transition-all duration-700"
              style={{
                filter: "contrast(1.02) saturate(1.1) brightness(1.05)",
              }}
            />
          </div>
        </motion.div>
      </div>

      {/* Scroll indicator - Hidden on mobile to prevent overlap */}
      <div className="absolute bottom-6 left-0 right-0 hidden md:flex flex-col items-center gap-2 pointer-events-none">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.5 }}
          className="flex flex-col items-center gap-2 cursor-pointer pointer-events-auto group"
          onClick={() => scrollTo("#about")}
        >
          <span className="text-gray-400 text-[9px] font-black tracking-[0.5em] uppercase group-hover:text-[#7B2FBE] transition-colors">Scroll</span>
          <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }}>
            <ChevronDown size={22} className="text-[#7B2FBE]" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
