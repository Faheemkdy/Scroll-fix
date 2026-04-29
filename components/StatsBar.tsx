"use client";

import { motion, useInView } from "framer-motion";
import { useRef, useEffect, useState } from "react";
import { CheckCircle2, ShieldCheck, Zap, Award } from "lucide-react";

const STATS = [
  { value: 2000, suffix: "+", label: "Devices Repaired", icon: <CheckCircle2 className="w-5 h-5" /> },
  { value: 1000, suffix: "+", label: "Happy Customers", icon: <ShieldCheck className="w-5 h-5" /> },
  { value: 24, suffix: "h", label: "Avg Turnaround", icon: <Zap className="w-5 h-5" /> },
  { value: 5, suffix: "yr", label: "Trusted Experience", icon: <Award className="w-5 h-5" /> },
];

function CountUp({ target, suffix }: { target: number; suffix: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const duration = 2000; // 2 seconds
    const steps = 60;
    const increment = target / steps;
    const interval = duration / steps;
    
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, interval);
    
    return () => clearInterval(timer);
  }, [inView, target]);

  return (
    <span ref={ref}>
      {count}{suffix}
    </span>
  );
}

export default function StatsBar() {
  return (
    <section className="bg-white py-12 px-4 relative z-20">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="group p-8 rounded-3xl bg-gray-50 border border-gray-100 hover:border-purple-200 hover:bg-white hover:shadow-xl hover:shadow-purple-100 transition-all duration-500 text-center"
            >
              <div className="flex justify-center mb-4 text-[#7B2FBE] group-hover:scale-110 transition-transform">
                {stat.icon}
              </div>
              <div className="text-3xl md:text-4xl font-black text-gray-900 mb-1">
                <CountUp target={stat.value} suffix={stat.suffix} />
              </div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
