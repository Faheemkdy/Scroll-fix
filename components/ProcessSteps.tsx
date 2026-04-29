"use client";

import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";
import { ClipboardCheck, Settings, Truck, CheckCircle2 } from "lucide-react";

const steps = [
  {
    icon: <ClipboardCheck className="w-6 h-6" />,
    title: "1. Diagnosis",
    desc: "We perform a comprehensive deep-scan of your hardware and software."
  },
  {
    icon: <Settings className="w-6 h-6" />,
    title: "2. Repair",
    desc: "Expert repair using genuine parts with high-precision instruments."
  },
  {
    icon: <Truck className="w-6 h-6" />,
    title: "3. Quality Check",
    desc: "Rigorous testing to ensure 100% stability before dispatch."
  },
  {
    icon: <CheckCircle2 className="w-6 h-6" />,
    title: "4. Delivery",
    desc: "Prompt delivery or pickup with a full workmanship guarantee."
  }
];

export default function ProcessSteps() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start center", "end center"]
  });

  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  return (
    <section className="relative z-10 rounded-t-[3rem] -mt-12 py-24 px-4 bg-white shadow-[0_-20px_40px_rgba(0,0,0,0.03)] overflow-hidden" id="process" ref={containerRef}>
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-24">
          <motion.span 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="inline-block text-[#7B2FBE] text-xs font-black uppercase tracking-[0.4em] mb-4"
          >
            OUR WORKFLOW
          </motion.span>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl md:text-5xl font-black text-gray-900"
          >
            How We Handle Your <span className="text-[#7B2FBE]">Repairs</span>
          </motion.h2>
        </div>

        <div className="relative">
          {/* Timeline Background Line */}
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-100 -translate-y-1/2 hidden lg:block" />
          
          {/* Animated Progress Line */}
          <motion.div 
            className="absolute top-1/2 left-0 right-0 h-1 bg-gradient-to-r from-[#7B2FBE] to-[#A855F7] -translate-y-1/2 origin-left hidden lg:block"
            style={{ scaleX }}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 relative z-10">
            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: i * 0.15, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center text-center lg:items-start lg:text-left"
              >
                <div className="w-20 h-20 rounded-3xl bg-white border-4 border-gray-50 flex items-center justify-center text-[#7B2FBE] shadow-xl shadow-purple-100 mb-8 transform group-hover:rotate-6 transition-all">
                  {step.icon}
                </div>
                <h3 className="text-xl font-black text-gray-900 mb-4 uppercase tracking-tighter italic">{step.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed font-medium">
                  {step.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
