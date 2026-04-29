"use client";

import { motion } from "framer-motion";
import { ShieldCheck, Zap, Laptop, Clock, Wrench, Headphones } from "lucide-react";

const reasons = [
  {
    icon: <ShieldCheck className="w-8 h-8" />,
    title: "100% Genuine Parts",
    desc: "We strictly use original spare parts for all repairs to ensure your device's longevity and performance."
  },
  {
    icon: <Zap className="w-8 h-8" />,
    title: "Ultra-Fast Turnaround",
    desc: "Most common repairs are completed within 24 hours. We value your time as much as you do."
  },
  {
    icon: <Wrench className="w-8 h-8" />,
    title: "Expert Certified Technicians",
    desc: "Our team consists of highly skilled engineers with over 5 years of experience in complex hardware diagnostics."
  }
];

export default function WhyChooseUs() {
  return (
    <section className="relative z-10 rounded-t-[3rem] -mt-12 py-24 px-4 bg-[#0F172A] shadow-[0_-20px_40px_rgba(0,0,0,0.2)] overflow-hidden" id="why-us">
      {/* Abstract Background Particles */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.03]" 
          style={{ backgroundImage: "radial-gradient(circle at 2px 2px, white 1px, transparent 0)", backgroundSize: "40px 40px" }} 
        />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="text-center mb-20">
          <motion.span 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="inline-block text-[#A855F7] text-xs font-black uppercase tracking-[0.4em] mb-4"
          >
            THE PCFIX ADVANTAGE
          </motion.span>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl md:text-6xl font-black text-white leading-tight"
          >
            Why Trusts <br />
            <span className="text-[#A855F7]">PCFix IT Solutions</span>
          </motion.h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {reasons.map((reason, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: i * 0.15, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -10 }}
              className="group relative p-10 rounded-[2.5rem] bg-white/5 border border-white/10 backdrop-blur-xl hover:bg-white/10 hover:border-purple-500/30 transition-all duration-500"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center text-purple-400 mb-8 group-hover:scale-110 transition-transform duration-500">
                {reason.icon}
              </div>
              <h3 className="text-xl font-bold text-white mb-4 tracking-tight">{reason.title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed font-medium group-hover:text-gray-300 transition-colors">
                {reason.desc}
              </p>
              
              {/* Bottom Glow */}
              <div className="absolute bottom-0 left-10 right-10 h-1 bg-gradient-to-r from-transparent via-purple-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
