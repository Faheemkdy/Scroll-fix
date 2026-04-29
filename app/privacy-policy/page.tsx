"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck, Eye, Database, Users, Lock } from "lucide-react";

const sections = [
  {
    icon: Eye,
    title: "Information We Collect",
    content: "When you book a service or contact us, we collect information including your name, email address, phone number, and device details. This information is used solely to deliver and improve our services to you."
  },
  {
    icon: Database,
    title: "How We Use Your Data",
    content: "Your data is used to process repair bookings, send service updates, provide customer support, and improve our service quality. We will never use your information for purposes beyond what is stated here."
  },
  {
    icon: Lock,
    title: "Data Security",
    content: "We implement industry-standard encryption and security protocols to protect your personal information. All data transfers are encrypted via SSL/TLS, and access to your data is strictly controlled and limited to authorized personnel only."
  },
  {
    icon: Users,
    title: "Third Parties",
    content: "We do not sell, trade, or rent your personal information to third parties. We may share data with trusted service partners (e.g., logistics for parts delivery) only as necessary to fulfill your service request."
  },
  {
    icon: ShieldCheck,
    title: "Your Rights",
    content: "You have the right to access, correct, or delete your personal data at any time. To submit a request, please contact us at pcfixmkm@gmail.com. We will respond to all requests within 7 business days."
  },
];

export default function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-[#0A0F1E] text-white">
      {/* Background decorative elements */}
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
              <ShieldCheck size={28} className="text-[#7B2FBE]" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-[#7B2FBE] mb-3">Legal</p>
              <h1 className="text-5xl md:text-6xl font-black tracking-tighter text-white leading-none">
                Privacy<br /><span className="text-[#7B2FBE]">Policy</span>
              </h1>
              <p className="text-gray-400 mt-4 text-sm font-medium max-w-lg">
                Your privacy is important to us. This policy outlines how PCFIX IT Solutions collects, uses, and safeguards your personal information.
              </p>
              <p className="text-[10px] text-gray-600 uppercase tracking-widest font-bold mt-4">Last updated: April 2025</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-20 space-y-6">
        {sections.map((section, i) => (
          <div
            key={i}
            className="bg-white/[0.03] border border-white/[0.07] rounded-3xl p-8 hover:border-[#7B2FBE]/30 hover:bg-white/[0.05] transition-all group"
          >
            <div className="flex items-start gap-5">
              <div className="w-12 h-12 rounded-2xl bg-[#7B2FBE]/10 border border-[#7B2FBE]/20 flex items-center justify-center flex-shrink-0 group-hover:bg-[#7B2FBE]/20 transition-colors">
                <section.icon size={20} className="text-[#7B2FBE]" />
              </div>
              <div>
                <h2 className="text-xs font-black text-white uppercase tracking-[0.2em] mb-3">{i + 1}. {section.title}</h2>
                <p className="text-gray-400 text-sm leading-relaxed font-medium">{section.content}</p>
              </div>
            </div>
          </div>
        ))}

        {/* Contact */}
        <div className="bg-gradient-to-br from-[#7B2FBE]/20 to-blue-500/10 border border-[#7B2FBE]/30 rounded-3xl p-10 text-center mt-12">
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-[#7B2FBE] mb-3">Questions?</p>
          <h3 className="text-2xl font-black text-white mb-3">We're here to help</h3>
          <p className="text-gray-400 text-sm mb-6">Contact our team for any privacy-related inquiries.</p>
          <a
            href="mailto:pcfixmkm@gmail.com"
            className="inline-flex items-center gap-2 bg-[#7B2FBE] text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-purple-600 transition-colors"
          >
            pcfixmkm@gmail.com
          </a>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-white/5 py-8 px-6">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <span className="font-black text-white text-lg tracking-tighter">PCFIX <span className="text-[#7B2FBE]">IT Solutions</span></span>
          <div className="flex gap-6 text-[11px] font-bold uppercase tracking-widest text-gray-500">
            <Link href="/privacy-policy" className="text-[#7B2FBE]">Privacy Policy</Link>
            <Link href="/terms-of-service" className="hover:text-[#7B2FBE] transition-colors">Terms of Service</Link>
            <Link href="/refund-policy" className="hover:text-[#7B2FBE] transition-colors">Refund Policy</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
