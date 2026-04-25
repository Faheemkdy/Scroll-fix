"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Phone } from "lucide-react";

const NAV_LINKS = [
  { label: "About", href: "#about" },
  { label: "Services", href: "#services" },
  { label: "Why Us", href: "#why-us" },
  { label: "Process", href: "#process" },
  { label: "Track Repair", href: "#track-repair" },
];

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollTo = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      const offset = 80;
      const elementPosition = target.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;
      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
      });
    }
  };

  return (
    <>
      <nav 
        className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-500 px-6 md:px-12 py-4 ${
          isScrolled 
            ? "bg-white/70 backdrop-blur-md border-b border-gray-200/50 py-3 shadow-sm" 
            : "bg-transparent py-6"
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo */}
          <div 
            className="flex flex-col cursor-pointer"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            <span className="text-xl font-black uppercase leading-none tracking-[0.15em] bg-gradient-to-b from-[#7B2FBE] to-[#4c1d95] bg-clip-text text-transparent" 
              style={{ fontFamily: "Arial Black, sans-serif" }}>
              PCFIX
            </span>
            <span className="text-[7px] font-bold tracking-[0.8em] text-gray-400 uppercase mt-1">
              IT Solutions
            </span>
          </div>

          {/* Desktop Links */}
          <div className="hidden lg:flex items-center gap-10">
            {NAV_LINKS.map(({ label, href }) => (
              <a 
                key={label} 
                href={href} 
                onClick={(e) => scrollTo(e, href)}
                className="text-gray-600 hover:text-[#7B2FBE] text-sm font-bold tracking-wide transition-all relative group"
              >
                {label}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-[#7B2FBE] group-hover:w-full transition-all duration-300" />
              </a>
            ))}
          </div>

          {/* CTA */}
          <div className="flex items-center gap-4">
            <a 
              href="tel:+918086326001"
              className="hidden sm:flex items-center gap-2 bg-[#7B2FBE] text-white text-xs font-bold px-6 py-3 rounded-xl hover:bg-[#6a28a5] transition-all shadow-lg shadow-purple-100 hover:-translate-y-0.5"
            >
              <Phone size={14} /> CALL NOW
            </a>
            
            {/* Mobile Toggle */}
            <button 
              className="lg:hidden p-2 text-gray-600 hover:text-[#7B2FBE] transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 z-[90] bg-white pt-24 px-6 flex flex-col gap-6 lg:hidden"
          >
            {NAV_LINKS.map(({ label, href }) => (
              <a 
                key={label} 
                href={href} 
                onClick={(e) => scrollTo(e, href)}
                className="text-2xl font-black text-gray-900 border-b border-gray-50 pb-4"
              >
                {label}
              </a>
            ))}
            <a 
              href="tel:+918086326001"
              className="mt-4 flex items-center justify-center gap-3 bg-[#7B2FBE] text-white font-bold py-5 rounded-2xl text-lg"
            >
              <Phone size={20} /> CALL US NOW
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
