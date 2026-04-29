"use client";

import Link from "next/link";
import { ArrowLeft, RefreshCcw, CheckCircle, XCircle, Clock, MessageSquare } from "lucide-react";

const sections = [
  {
    icon: CheckCircle,
    highlight: false,
    title: "Refund Eligibility",
    content: "You are eligible for a refund if the repair service did not resolve the reported issue, or if a previously repaired fault recurs within the warranty period. Eligibility is determined after a technical review by our team."
  },
  {
    icon: Clock,
    highlight: true,
    title: "One-Week Request Window",
    heading: "7 Days from Service Completion",
    content: "All refund requests must be submitted within 7 calendar days (one week) from the date your device was returned to you. Requests made after this window will not be eligible for a refund, but may be covered under the standard 30-day workmanship warranty."
  },
  {
    icon: XCircle,
    highlight: false,
    title: "Non-Refundable Items & Services",
    content: "The following are not eligible for refunds: (1) Activated software licenses & subscriptions. (2) Consumable parts used during service (thermal paste, cleaning agents, cables). (3) Service charges where the device was damaged due to customer negligence after repair. (4) Data recovery services once the process has been initiated."
  },
  {
    icon: MessageSquare,
    highlight: false,
    title: "How to Request a Refund",
    content: "To initiate a refund, please contact us at pcfixmkm@gmail.com or visit our workshop with your original service receipt. Please include your booking reference, contact number, and a description of the issue. Our team will review and respond within 2 business days."
  },
  {
    icon: RefreshCcw,
    highlight: false,
    title: "Refund Processing Time",
    content: "Approved refunds will be processed within 5-7 business days. Refunds are issued via the original payment method (UPI, bank transfer, or cash). We do not charge any processing fees for refunds."
  },
];

export default function RefundPolicy() {
  return (
    <main className="min-h-screen bg-[#0A0F1E] text-white">
      <div className="fixed top-0 right-0 w-[600px] h-[600px] bg-[#7B2FBE]/10 rounded-full blur-[160px] pointer-events-none" />
      <div className="fixed bottom-0 left-0 w-[400px] h-[400px] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Hero Header */}
      <div className="relative border-b border-white/5">
        <div className="max-w-5xl mx-auto px-6 pt-12 pb-16">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 hover:text-[#7B2FBE] transition-colors mb-12 group"
          >
            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </Link>

          <div className="flex items-start gap-6">
            <div className="w-16 h-16 rounded-2xl bg-[#7B2FBE]/20 border border-[#7B2FBE]/30 flex items-center justify-center flex-shrink-0 mt-1">
              <RefreshCcw size={28} className="text-[#7B2FBE]" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-[#7B2FBE] mb-3">Legal</p>
              <h1 className="text-5xl md:text-6xl font-black tracking-tighter text-white leading-none">
                Refund<br /><span className="text-[#7B2FBE]">Policy</span>
              </h1>
              <p className="text-gray-400 mt-4 text-sm font-medium max-w-lg">
                We stand behind the quality of our work. Review our straightforward refund policy below.
              </p>
              <p className="text-[10px] text-gray-600 uppercase tracking-widest font-bold mt-4">Last updated: April 2025</p>
            </div>
          </div>
        </div>
      </div>

      {/* Key Stat Banner */}
      <div className="max-w-5xl mx-auto px-6 pt-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { value: "7 Days", label: "Refund Request Window" },
            { value: "30 Days", label: "Workmanship Warranty" },
            { value: "5-7 Days", label: "Processing Time" },
          ].map((stat) => (
            <div key={stat.label} className="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-6 text-center">
              <p className="text-3xl font-black text-[#7B2FBE] mb-1">{stat.value}</p>
              <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-12 space-y-6">
        {sections.map((section, i) => (
          <div
            key={i}
            className={`rounded-3xl p-8 transition-all group ${
              section.highlight
                ? "bg-[#7B2FBE]/10 border border-[#7B2FBE]/40"
                : "bg-white/[0.03] border border-white/[0.07] hover:border-[#7B2FBE]/30 hover:bg-white/[0.05]"
            }`}
          >
            <div className="flex items-start gap-5">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 transition-colors ${
                section.highlight
                  ? "bg-[#7B2FBE]/30 border border-[#7B2FBE]/50"
                  : "bg-[#7B2FBE]/10 border border-[#7B2FBE]/20 group-hover:bg-[#7B2FBE]/20"
              }`}>
                <section.icon size={20} className="text-[#7B2FBE]" />
              </div>
              <div>
                <h2 className="text-xs font-black text-white uppercase tracking-[0.2em] mb-1">{i + 1}. {section.title}</h2>
                {section.highlight && section.heading && (
                  <p className="text-[#7B2FBE] font-black text-lg mb-2">{section.heading}</p>
                )}
                <p className="text-gray-400 text-sm leading-relaxed font-medium">{section.content}</p>
              </div>
            </div>
          </div>
        ))}

        <div className="bg-gradient-to-br from-[#7B2FBE]/20 to-blue-500/10 border border-[#7B2FBE]/30 rounded-3xl p-10 text-center mt-6">
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-[#7B2FBE] mb-3">Need a Refund?</p>
          <h3 className="text-2xl font-black text-white mb-3">We'll make it right</h3>
          <p className="text-gray-400 text-sm mb-6">Contact us within 7 days of service completion and we'll take care of it.</p>
          <div className="flex justify-center">
            <a
              href="tel:+918086326001"
              className="inline-flex items-center justify-center gap-2 bg-white/10 border border-white/20 text-white px-10 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-white/20 transition-colors"
            >
              Call +91 80863 26001
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 py-8 px-6">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <span className="font-black text-white text-lg tracking-tighter">PCFIX <span className="text-[#7B2FBE]">IT Solutions</span></span>
          <div className="flex gap-6 text-[11px] font-bold uppercase tracking-widest text-gray-500">
            <Link href="/privacy-policy" className="hover:text-[#7B2FBE] transition-colors">Privacy Policy</Link>
            <Link href="/terms-of-service" className="hover:text-[#7B2FBE] transition-colors">Terms of Service</Link>
            <Link href="/refund-policy" className="text-[#7B2FBE]">Refund Policy</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
