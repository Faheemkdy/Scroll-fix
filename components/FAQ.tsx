"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus, ChevronDown } from "lucide-react";

const faqs = [
  {
    question: "How long does a typical laptop repair take?",
    answer: "Most common repairs like screen replacements, battery swaps, or software optimization are completed within 24 hours. Complex motherboard repairs may take 2-4 working days."
  },
  {
    question: "Do you provide onsite support for businesses?",
    answer: "Yes, we have a dedicated team for onsite IT support in Malappuram. We handle networking, server maintenance, and bulk computer servicing for offices and institutions."
  },
  {
    question: "Are the spare parts genuine?",
    answer: "Absolutely. We pride ourselves on using only 100% genuine and certified spare parts. We also provide a warranty on most of our replacement components."
  },
  {
    question: "Can I track my repair status online?",
    answer: "Yes! Use our 'Repair Tracker' section. Just enter your reference number to see the live status of your device."
  }
];

export default function FAQ() {
  const [activeIndex, setActiveIndex] = useState<number | null>(0);

  return (
    <section className="relative z-10 rounded-t-[3rem] -mt-12 py-24 px-4 bg-white shadow-[0_-20px_40px_rgba(0,0,0,0.03)]" id="faq">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <motion.span 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="inline-block text-[#7B2FBE] text-xs font-black uppercase tracking-[0.4em] mb-4"
          >
            QUESTIONS & ANSWERS
          </motion.span>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl md:text-5xl font-black text-gray-900"
          >
            Common Queries
          </motion.h2>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
              className={`rounded-2xl border transition-all duration-300 ${
                activeIndex === i 
                  ? "bg-white border-[#7B2FBE]/20 shadow-xl shadow-purple-100/50" 
                  : "bg-white border-gray-100 hover:border-gray-200"
              }`}
            >
              <button
                onClick={() => setActiveIndex(activeIndex === i ? null : i)}
                className="w-full px-8 py-6 flex items-center justify-between text-left"
              >
                <span className={`text-lg font-bold tracking-tight transition-colors ${
                  activeIndex === i ? "text-[#7B2FBE]" : "text-gray-900"
                }`}>
                  {faq.question}
                </span>
                <div className={`p-2 rounded-xl transition-all duration-300 ${
                  activeIndex === i ? "bg-[#7B2FBE] text-white rotate-180" : "bg-gray-50 text-gray-400"
                }`}>
                  <ChevronDown size={18} />
                </div>
              </button>
              
              <AnimatePresence>
                {activeIndex === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="px-8 pb-8 text-gray-500 leading-relaxed font-medium text-sm">
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
