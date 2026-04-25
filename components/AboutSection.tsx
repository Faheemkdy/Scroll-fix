"use client";

import { motion, useSpring, useTransform, animate, useInView } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ShieldCheck, Zap, IndianRupee, Settings } from "lucide-react";

// --- Components ---

function Counter({ value, duration = 2 }: { value: string; duration?: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  const [displayValue, setDisplayValue] = useState("0");
  
  // Extract number and suffix (e.g., "2000+" -> 2000, "+")
  const numericValue = parseInt(value.replace(/[^0-9]/g, "")) || 0;
  const suffix = value.replace(/[0-9]/g, "");

  useEffect(() => {
    if (isInView) {
      const controls = animate(0, numericValue, {
        duration,
        onUpdate: (latest) => setDisplayValue(Math.floor(latest).toLocaleString()),
      });
      return () => controls.stop();
    }
  }, [isInView, numericValue, duration]);

  return (
    <span ref={ref}>
      {displayValue}
      {suffix}
    </span>
  );
}

const trustFeatures = [
  { icon: <ShieldCheck className="w-5 h-5" />, text: "Genuine Spare Parts" },
  { icon: <Settings className="w-5 h-5" />, text: "Expert Technicians" },
  { icon: <Zap className="w-5 h-5" />, text: "Fast Delivery" },
  { icon: <IndianRupee className="w-5 h-5" />, text: "Affordable Pricing" },
];

const stats = [
  { label: "Devices Repaired", value: "2000+" },
  { label: "Happy Clients", value: "1000+" },
  { label: "Quick Support", value: "24H" },
  { label: "Years Experience", value: "5+" },
];

export default function AboutSection() {
  return (
    <section 
      className="relative py-28 px-4 bg-white overflow-hidden" 
      id="about"
    >
      {/* Subtle Background Accents */}
      <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-purple-50/30 to-transparent pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-1/4 h-1/2 bg-gradient-to-tr from-purple-50/20 to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center"
        >
          
          {/* Left Side: Image */}
          <motion.div
            initial={{ opacity: 0, x: -60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            <div className="relative rounded-[2.5rem] overflow-hidden shadow-[0_20px_50px_rgba(123,47,190,0.1)] group">
              <Image
                src="/about-technician.png"
                alt="Expert technician repairing a computer at PCFix IT Solutions"
                width={800}
                height={1000}
                className="w-full h-auto object-cover transform group-hover:scale-105 transition-transform duration-1000 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            </div>
            
            {/* Floating decorative cards or elements could go here, but keeping it clean for now */}
            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-purple-100/50 rounded-full blur-3xl -z-10" />
          </motion.div>

          {/* Right Side: Content */}
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          >
            <div className="mb-8">
              <span className="inline-block bg-purple-50 text-[#7B2FBE] text-[10px] font-bold uppercase tracking-[0.3em] px-6 py-2.5 rounded-full mb-6 border border-purple-100/50 shadow-sm">
                ABOUT US
              </span>
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-black text-gray-900 leading-[1.1] mb-8">
                Trusted Computer Sales & <span className="text-[#7B2FBE]">Service Experts</span> in Malappuram
              </h2>
              <div className="w-20 h-1.5 bg-[#7B2FBE] rounded-full mb-8 opacity-20" />
            </div>
            
            <p className="text-lg text-gray-600 leading-relaxed mb-12 font-medium opacity-80 max-w-2xl">
              PCFix IT Solutions provides professional computer sales, laptop repair, desktop service, CCTV installation, networking solutions, printer support, and IT maintenance for homes and businesses. We focus on fast service, genuine parts, affordable pricing, and customer satisfaction.
            </p>

            {/* Trust Features Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-14">
              {trustFeatures.map((feature, index) => (
                <motion.div 
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.4 + index * 0.1 }}
                  className="flex items-center gap-4 text-gray-800 group cursor-default"
                >
                  <div className="flex-shrink-0 w-12 h-12 bg-white border border-gray-100 rounded-2xl flex items-center justify-center text-[#7B2FBE] shadow-sm group-hover:shadow-md group-hover:bg-[#7B2FBE] group-hover:text-white transition-all duration-300">
                    {feature.icon}
                  </div>
                  <span className="font-bold text-[13px] tracking-wide uppercase opacity-80 group-hover:opacity-100 transition-opacity">{feature.text}</span>
                </motion.div>
              ))}
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-14">
              {stats.map((stat, index) => (
                <motion.div
                  key={index}
                  whileHover={{ y: -8 }}
                  className="bg-white p-7 rounded-3xl border border-gray-50 shadow-[0_10px_30px_rgba(0,0,0,0.02)] hover:shadow-[0_20px_40px_rgba(123,47,190,0.08)] transition-all duration-500 text-center"
                >
                  <div className="text-3xl font-black text-[#7B2FBE] mb-2">
                    <Counter value={stat.value} />
                  </div>
                  <div className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em]">{stat.label}</div>
                </motion.div>
              ))}
            </div>

            {/* Buttons */}
            <div className="flex flex-col sm:flex-row gap-5">
              <button 
                onClick={() => document.querySelector("#services")?.scrollIntoView({ behavior: "smooth" })}
                className="relative group px-10 py-5 bg-[#7B2FBE] text-white font-extrabold text-sm rounded-2xl overflow-hidden transition-all duration-300 shadow-xl shadow-purple-200 hover:shadow-purple-300 hover:-translate-y-1"
              >
                <span className="relative z-10">Our Services</span>
                <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity" />
              </button>
              <button 
                onClick={() => document.querySelector("#contact")?.scrollIntoView({ behavior: "smooth" })}
                className="px-10 py-5 border-2 border-gray-100 text-gray-500 font-extrabold text-sm rounded-2xl hover:border-[#7B2FBE]/30 hover:text-[#7B2FBE] hover:bg-purple-50/50 transition-all duration-500"
              >
                Contact Us
              </button>
            </div>
          </motion.div>

        </motion.div>
      </div>
    </section>
  );
}
