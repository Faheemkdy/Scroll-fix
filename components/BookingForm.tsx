"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { services } from "./ServicesGrid";
import { Calendar, Clock, MapPin, User, Phone, Mail, Cpu, FileText, CheckCircle2 } from "lucide-react";

const TIME_SLOTS = [
  "10:00 AM", "11:00 AM", "12:00 PM", "01:00 PM",
  "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM",
];

const parseTime = (slot: string) => {
  const [time, modifier] = slot.split(" ");
  let [hours, minutes] = time.split(":").map(Number);
  if (modifier === "PM" && hours < 12) hours += 12;
  if (modifier === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
};

const DEVICE_TYPES = [
  { value: "Computer", label: "Computer (Desktop/Tower)" },
  { value: "Laptop", label: "Laptop" },
  { value: "Printer", label: "Printer" },
  { value: "Network/CCTV", label: "Network / CCTV" },
  { value: "Other", label: "Other" },
];

export default function BookingForm() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  const [formData, setFormData] = useState({
    full_name: "",
    phone_number: "",
    email: "",
    device_type: "Computer",
    other_device: "",
    service_needed: services[0].title,
    other_service: "",
    complaint_description: "",
    preferred_date: "",
    preferred_time_slot: "",
    address: "",
    pickup_needed: false,
    website_url: "", // Honeypot field (hidden)
  });

  const [startTime, setStartTime] = useState(0);

  useEffect(() => {
    setStartTime(Date.now());
  }, []);

  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  useEffect(() => {
    if (formData.preferred_date) {
      checkAvailability(formData.preferred_date);
    } else {
      setAvailableSlots([]);
    }
  }, [formData.preferred_date]);

  const checkAvailability = async (dateStr: string) => {
    const date = new Date(dateStr);
    if (date.getDay() === 0) { setAvailableSlots([]); return; }
    try {
      setBlockReason("");
      const { data: blocks } = await supabase.from("time_blocks").select("blocked_time_slot, reason").eq("blocked_date", dateStr);
      
      if (blocks?.some((b: any) => b.blocked_time_slot === "ALL")) { 
        setAvailableSlots([]); 
        setBlockReason(blocks.find((b: any) => b.blocked_time_slot === "ALL")?.reason || "Fully booked or unavailable");
        return; 
      }
      
      const { data: bookings } = await supabase.from("bookings").select("preferred_time_slot").eq("preferred_date", dateStr);
      const bookedSlots = bookings?.map((b: any) => b.preferred_time_slot) || [];
      const adminBlocked = blocks?.map((b: any) => b.blocked_time_slot) || [];
      const unavailable = new Set([...bookedSlots, ...adminBlocked]);
      
      let filteredSlots = TIME_SLOTS.filter((slot) => !unavailable.has(slot));

      // Filter out past slots if date is today
      const now = new Date();
      const todayStr = now.toLocaleDateString('en-CA'); // YYYY-MM-DD
      if (dateStr === todayStr) {
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        filteredSlots = filteredSlots.filter(slot => parseTime(slot) > currentMinutes);
      }

      setAvailableSlots(filteredSlots);

      if (adminBlocked.length > 0) {
        setBlockReason("Some slots are restricted for maintenance/other reasons.");
      }
    } catch (err) { console.error(err); }
  };

  const [minDate, setMinDate] = useState("");

  useEffect(() => {
    const today = new Date().toLocaleDateString('en-CA');
    setMinDate(today);
    setFormData(prev => ({ ...prev, preferred_date: today }));
  }, []);

  const handleChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg("");

    // 1. Honeypot check
    if (formData.website_url) {
      console.warn("Honeypot triggered");
      setIsSubmitting(false);
      return;
    }

    // 2. Submission timing check (Bots submit instantly)
    const timeTaken = (Date.now() - startTime) / 1000;
    if (timeTaken < 3) {
      setErrorMsg("Submission too fast. Please wait a moment.");
      setIsSubmitting(false);
      return;
    }

    // Validations
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(formData.phone_number.replace(/\D/g, ''))) {
      setErrorMsg("Phone number must be exactly 10 digits.");
      setIsSubmitting(false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      setErrorMsg("Please enter a valid email address.");
      setIsSubmitting(false);
      return;
    }

    try {
      // Clean up data for database insertion
      const submissionData = { ...formData };
      
      // Merge "Other" fields if selected
      if (submissionData.device_type === "Other") {
        submissionData.device_type = submissionData.other_device || "Other";
      }
      if (submissionData.service_needed === "Other") {
        submissionData.service_needed = submissionData.other_service || "Other";
      }

      // Remove internal state fields that don't exist in DB
      const { other_device, other_service, website_url, ...finalData } = submissionData as any;

      const { error } = await supabase.from("bookings").insert([finalData]);
      if (error) throw error;

      // Trigger Email Notifications via Next.js API Route
      fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'NEW_BOOKING',
          booking: finalData
        })
      }).catch(err => console.error("Failed to trigger emails:", err));

      setSubmitted(true);
    } catch (error: any) {
      setErrorMsg(error.message || "Submission failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputBase =
    "w-full bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-400 px-4 py-3.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all duration-200 font-sans";

  const labelBase = "block text-[10px] font-mono uppercase tracking-[0.35em] text-gray-400 mb-2.5";

  return (
    <section
      id="booking-section"
      className="relative z-10 rounded-t-[3rem] -mt-12 py-24 px-4 overflow-hidden shadow-[0_-20px_40px_rgba(0,0,0,0.1)]"
      style={{ background: "linear-gradient(135deg, #7B2FBE, #4c1d95)" }}
    >
      {/* Background shapes */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 -right-20 w-[600px] h-[600px] bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 -left-20 w-[400px] h-[400px] bg-black/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto">
        {/* Header */}
        <div ref={ref} className="text-center mb-20">
          <motion.span
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ duration: 0.6 }}
            className="inline-block bg-white/20 text-white text-[10px] font-black uppercase tracking-[0.4em] px-6 py-2.5 rounded-full mb-6"
          >
            REPAIR BOOKING
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 24 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="text-4xl md:text-6xl font-black text-white leading-tight mb-4 tracking-tighter"
          >
            Book Your Service <span className="text-purple-200">Today</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-purple-100 text-lg font-medium opacity-80"
          >
            Fast Pickup · Trusted Repairs · Expert Support
          </motion.p>
        </div>

        {/* Success State */}
        {submitted ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-24 bg-white rounded-[3rem] shadow-2xl"
          >
            <div className="flex justify-center mb-8">
              <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center">
                <CheckCircle2 size={40} className="text-green-500" strokeWidth={1.5} />
              </div>
            </div>
            <h3 className="text-3xl font-black text-gray-900 mb-4 tracking-tight">Booking Confirmed!</h3>
            <p className="text-gray-500 text-sm font-medium mb-10 max-w-md mx-auto">Our team will reach out to you shortly via phone to confirm your appointment details.</p>
            <button
              onClick={() => setSubmitted(false)}
              className="px-10 py-4 bg-[#7B2FBE] text-white font-black text-sm rounded-2xl hover:bg-[#6a28a5] transition-all duration-300 shadow-xl shadow-purple-100"
            >
              Make Another Booking
            </button>
          </motion.div>
        ) : (
          <motion.form
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.3 }}
            onSubmit={handleSubmit}
            className="bg-white rounded-[2.5rem] shadow-2xl p-10 md:p-16 border border-white/20"
          >

            {errorMsg && (
              <div className="mb-10 px-6 py-4 border border-red-200 bg-red-50 text-red-600 text-sm font-bold rounded-2xl flex items-center gap-3">
                <span className="text-lg">⚠</span> {errorMsg}
              </div>
            )}

            {/* ── Row 1: Personal ── */}
            <div className="mb-14">
              <p className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400 mb-8 pb-4 border-b border-gray-100">
                01 — Personal Details
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <FormField label="Name" icon={<User size={14} />}>
                  <input
                    required type="text" name="full_name"
                    value={formData.full_name} onChange={handleChange}
                    className={inputBase} placeholder="Enter your name"
                    suppressHydrationWarning
                  />
                </FormField>
                <FormField label="Enter your Number" icon={<Phone size={14} />}>
                  <input
                    required type="tel" name="phone_number"
                    value={formData.phone_number} onChange={handleChange}
                    className={inputBase} placeholder="10-digit number"
                    maxLength={15}
                    suppressHydrationWarning
                  />
                </FormField>
                <FormField label="Enter your Email" icon={<Mail size={14} />}>
                  <input
                    type="email" name="email"
                    value={formData.email} onChange={handleChange}
                    className={inputBase} placeholder="you@email.com (Optional)"
                    suppressHydrationWarning
                  />
                </FormField>
              </div>
            </div>

            {/* ── Row 2: Device & Service ── */}
            <div className="mb-14">
              <p className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400 mb-8 pb-4 border-b border-gray-100">
                02 — Device & Service
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                <FormField label="Device Type" icon={<Cpu size={14} />}>
                  <select
                    name="device_type" value={formData.device_type} onChange={handleChange}
                    className={inputBase}
                    suppressHydrationWarning
                  >
                    {DEVICE_TYPES.map((d) => (
                      <option key={d.value} value={d.value}>{d.label}</option>
                    ))}
                  </select>
                  {formData.device_type === "Other" && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
                      <input
                        required type="text" name="other_device"
                        value={formData.other_device} onChange={handleChange}
                        className={inputBase} placeholder="Enter your device type"
                      />
                    </motion.div>
                  )}
                </FormField>
                <FormField label="Service Required" icon={<FileText size={14} />}>
                  <select
                    name="service_needed" value={formData.service_needed} onChange={handleChange}
                    className={inputBase}
                    suppressHydrationWarning
                  >
                    {services.map((s) => (
                      <option key={s.title} value={s.title}>{s.title}</option>
                    ))}
                    <option value="Other">Other Service</option>
                  </select>
                  {formData.service_needed === "Other" && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
                      <input
                        required type="text" name="other_service"
                        value={formData.other_service} onChange={handleChange}
                        className={inputBase} placeholder="Enter service needed"
                      />
                    </motion.div>
                  )}
                </FormField>
              </div>
              <FormField label="Describe the Issue" icon={<FileText size={14} />}>
                <textarea
                  rows={3} name="complaint_description"
                  value={formData.complaint_description} onChange={handleChange}
                  className={inputBase} placeholder="Please describe the problem in detail... (Optional)"
                  suppressHydrationWarning
                />
                <p className="text-[10px] text-gray-400 mt-3 italic font-medium">Example: Laptop screen flicker, virus issue, etc.</p>
              </FormField>
            </div>

            {/* ── Row 3: Scheduling ── */}
            <div className="mb-14">
              <p className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400 mb-8 pb-4 border-b border-gray-100">
                03 — Schedule
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                <FormField label="Preferred Date" icon={<Calendar size={14} />}>
                  <input
                    required type="date" name="preferred_date"
                    value={formData.preferred_date} onChange={handleChange}
                    min={minDate}
                    className={inputBase}
                    style={{ colorScheme: "light" }}
                    suppressHydrationWarning
                  />
                </FormField>
                <FormField label="Preferred Time Slot" icon={<Clock size={14} />}>
                  <select
                    required name="preferred_time_slot"
                    value={formData.preferred_time_slot} onChange={handleChange}
                    className={`${inputBase} disabled:opacity-30`}
                    disabled={!formData.preferred_date || availableSlots.length === 0}
                  >
                    <option value="">
                      {!formData.preferred_date
                        ? "Select a date first"
                        : availableSlots.length === 0
                          ? "No slots available"
                          : "Choose a slot"}
                    </option>
                    {availableSlots.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                  {blockReason && (
                    <p className="text-[#7B2FBE] text-[10px] font-bold mt-3 tracking-widest uppercase flex items-center gap-2">
                      <span className="w-1 h-1 bg-[#7B2FBE] rounded-full animate-pulse" />
                      Note: {blockReason}
                    </p>
                  )}
                  {formData.preferred_date && availableSlots.length === 0 && !blockReason && (
                    <p className="text-red-400 text-[10px] font-bold mt-3 tracking-widest uppercase">
                      Unavailable — choose another date
                    </p>
                  )}
                </FormField>
              </div>
              <FormField label="Full Address" icon={<MapPin size={14} />}>
                <textarea
                  rows={2} name="address"
                  value={formData.address} onChange={handleChange}
                  className={inputBase} placeholder="House no, Street, City, Pincode... (Optional)"
                />
              </FormField>
            </div>

            {/* Pickup checkbox */}
            <label className="flex items-center gap-4 cursor-pointer group mb-14 bg-gray-50 p-6 rounded-2xl border border-gray-100 hover:border-purple-200 transition-all">
              <input
                type="checkbox" name="pickup_needed"
                checked={formData.pickup_needed} onChange={handleChange}
                className="w-6 h-6 rounded border-gray-300 text-[#7B2FBE] focus:ring-[#7B2FBE]"
              />
              <span className="text-gray-600 text-sm font-bold group-hover:text-gray-900 transition-colors">
                Request device pickup — we collect, repair & deliver.
              </span>
            </label>

            {/* Terms & Privacy acceptance */}
            <label className={`flex items-start gap-4 cursor-pointer group mb-6 p-5 rounded-2xl border transition-all ${
              acceptedTerms ? 'bg-purple-50 border-purple-300' : 'bg-gray-50 border-gray-100 hover:border-purple-200'
            }`}>
              <div className={`w-6 h-6 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
                acceptedTerms ? 'bg-[#7B2FBE] border-[#7B2FBE]' : 'border-gray-300'
              }`}>
                {acceptedTerms && (
                  <svg width="12" height="10" viewBox="0 0 12 10" fill="none">
                    <path d="M1 5L4.5 8.5L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <input
                type="checkbox"
                className="hidden"
                checked={acceptedTerms}
                onChange={e => setAcceptedTerms(e.target.checked)}
              />
              <span className="text-gray-600 text-sm leading-relaxed">
                I have read and agree to the{" "}
                <a href="/privacy-policy" target="_blank" className="text-[#7B2FBE] font-bold hover:underline">Privacy Policy</a>,{" "}
                <a href="/terms-of-service" target="_blank" className="text-[#7B2FBE] font-bold hover:underline">Terms of Service</a>, and{" "}
                <a href="/refund-policy" target="_blank" className="text-[#7B2FBE] font-bold hover:underline">Refund Policy</a>.
              </span>
            </label>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting || !formData.preferred_time_slot || !acceptedTerms}
              className="w-full py-5 bg-[#7B2FBE] text-white font-black text-sm rounded-2xl
                hover:bg-[#6a28a5] hover:-translate-y-1 transition-all duration-300
                shadow-2xl shadow-purple-200
                disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Submitting..." : "Confirm Booking"}
            </button>

            {/* Honeypot field - hidden from users */}
            <div style={{ display: 'none' }} aria-hidden="true">
              <input 
                type="text" 
                name="website_url" 
                tabIndex={-1} 
                autoComplete="off" 
                value={formData.website_url} 
                onChange={handleChange} 
              />
            </div>
          </motion.form>
        )}
      </div>
    </section>
  );
}

function FormField({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <label className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.35em] text-gray-400 mb-2.5">
        <span className="text-[#7B2FBE]">{icon}</span>
        {label}
      </label>
      {children}
    </div>
  );
}
