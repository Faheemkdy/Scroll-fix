"use client";

import { useRef, useEffect, useState } from "react";
import { motion, useInView } from "framer-motion";
import {
  Laptop, Monitor, Printer, RefreshCw, Smartphone,
  Wifi, Wrench, ShieldCheck, Truck, ArrowRight
} from "lucide-react";

const WebDevIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="16 18 22 12 16 6"></polyline>
    <polyline points="8 6 2 12 8 18"></polyline>
  </svg>
);

export const services = [
  { title: "Computer Sales & Service", icon: Monitor, desc: "Desktop towers, all-in-ones, custom builds — sold, serviced and supported." },
  { title: "Laptop Sales & Service", icon: Laptop, desc: "Any brand, any model. Screen replacements, keyboard swaps, battery upgrades." },
  { title: "Printer Service", icon: Printer, desc: "Laser, inkjet, wide-format. Onsite servicing and part replacement." },
  { title: "Toner Refilling", icon: RefreshCw, desc: "Quality-matched toner refills for all major printer brands." },
  { title: "Software & OS Installation", icon: Smartphone, desc: "OS installs, driver updates, antivirus, ERP and productivity suites." },
  { title: "Website & App Development", icon: WebDevIcon, desc: "Custom websites, e-commerce stores, and mobile applications tailored to your business." },
  { title: "Networking & Wi-Fi Solutions", icon: Wifi, desc: "Structured cabling, routers, switches, VPN and Wi-Fi optimisation." },
  { title: "Accessories & Upgrades", icon: Wrench, desc: "RAM, SSDs, GPUs, peripherals — genuine parts and expert fitting." },
  { title: "CCTV Setup", icon: ShieldCheck, desc: "HD & IP camera systems with remote monitoring and cloud backup." },
  { title: "Onsite IT Support", icon: Truck, desc: "On-demand engineers dispatched to your home or office, same day." },
];

export default function ServicesGrid() {
  return (
    <>
      {/* ── Services Grid ── */}
      <section className="relative z-10 rounded-t-[3rem] -mt-12 py-24 px-4 bg-[#fafafa] shadow-[0_-20px_40px_rgba(0,0,0,0.03)]" id="services">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="inline-block text-xs font-semibold uppercase tracking-widest px-4 py-2 rounded-full mb-6"
              style={{ background: "#f3e8ff", color: "#7B2FBE" }}>
              What We Do
            </span>
            <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-4">
              Complete IT Solutions<br />
              <span style={{ color: "#7B2FBE" }}>Under One Roof</span>
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto text-base leading-relaxed">
              From hardware repairs to network setup — we handle everything.
            </p>
          </motion.div>

          {/* Stagger Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((service, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.55, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -6, boxShadow: "0 20px 40px rgba(123,47,190,0.1)" }}
                className="group bg-white border border-gray-100 rounded-2xl p-7 cursor-pointer transition-colors duration-300 hover:border-purple-200"
              >
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-5 transition-colors duration-300"
                  style={{ background: "#f3e8ff" }}
                >
                  <service.icon size={22} style={{ color: "#7B2FBE" }} className="group-hover:scale-110 transition-transform" />
                </motion.div>
                <h3 className="text-gray-900 font-bold text-lg mb-2 leading-tight group-hover:text-purple-700 transition-colors duration-300">
                  {service.title}
                </h3>
                <p className="text-gray-500 text-sm leading-relaxed">{service.desc}</p>
              </motion.div>
            ))}
          </div>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-center mt-16"
          >
            <p className="text-gray-400 text-sm mb-6"><strong>All services backed by a 30-day workmanship guarantee</strong></p>
            <motion.a
              href="#booking-section"
              onClick={(e) => { e.preventDefault(); document.querySelector("#booking-section")?.scrollIntoView({ behavior: "smooth" }); }}
              whileHover={{ scale: 1.04, boxShadow: "0 12px 32px rgba(123,47,190,0.3)" }}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-2 text-white font-semibold px-8 py-4 rounded-xl transition-all"
              style={{ background: "linear-gradient(135deg, #7B2FBE, #9b4de0)" }}
            >
              Book a Service Now <ArrowRight size={18} />
            </motion.a>
          </motion.div>
        </div>
      </section>
    </>
  );
}
