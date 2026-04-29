"use client";

import Link from "next/link";
import { ArrowLeft, FileText, CreditCard, Wrench, HardDrive, AlertTriangle } from "lucide-react";

const sections = [
  {
    icon: FileText,
    title: "Acceptance of Terms",
    content: "By accessing our website or using any of our services, you confirm that you have read, understood, and agreed to these Terms of Service. If you do not agree, please refrain from using our services."
  },
  {
    icon: Wrench,
    title: "Service Warranty",
    content: "All hardware repairs are backed by a 30-day limited warranty on workmanship from the date of service completion. Replacement components are covered under their respective manufacturer warranties. Warranty is void if the device is tampered with after repair."
  },
  {
    icon: HardDrive,
    title: "Data Responsibility",
    content: "PCFIX IT Solutions strongly advises customers to back up all data before submitting a device for repair. We are not liable for any data loss that occurs during the diagnostic or repair process, whether accidental or due to hardware failure."
  },
  {
    icon: CreditCard,
    title: "Payment Terms",
    content: "Full payment for all services is required upon completion and before the device is returned to the customer. We accept cash, UPI, and bank transfers. Estimates are provided before work begins and are subject to change only with customer approval."
  },
  {
    icon: AlertTriangle,
    title: "Limitation of Liability",
    content: "PCFIX IT Solutions' total liability shall not exceed the amount paid for the specific service in question. We are not responsible for indirect, incidental, or consequential damages arising from the use or inability to use our services."
  },
];

export default function TermsOfService() {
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
              <FileText size={28} className="text-[#7B2FBE]" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-[#7B2FBE] mb-3">Legal</p>
              <h1 className="text-5xl md:text-6xl font-black tracking-tighter text-white leading-none">
                Terms of<br /><span className="text-[#7B2FBE]">Service</span>
              </h1>
              <p className="text-gray-400 mt-4 text-sm font-medium max-w-lg">
                Please read these terms carefully before using any PCFIX IT Solutions services. These terms govern your relationship with us.
              </p>
              <p className="text-[10px] text-gray-600 uppercase tracking-widest font-bold mt-4">Last updated: April 2025</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-20 space-y-6">
        {/* Important Notice */}
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-3xl p-6 flex items-start gap-4">
          <AlertTriangle size={20} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-amber-200 text-sm font-medium leading-relaxed">
            <strong className="text-amber-400">Important:</strong> Always back up your data before submitting your device. PCFIX IT Solutions is not responsible for data loss during the repair process.
          </p>
        </div>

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

        <div className="bg-gradient-to-br from-[#7B2FBE]/20 to-blue-500/10 border border-[#7B2FBE]/30 rounded-3xl p-10 text-center mt-12">
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-[#7B2FBE] mb-3">Questions?</p>
          <h3 className="text-2xl font-black text-white mb-3">Need clarification?</h3>
          <p className="text-gray-400 text-sm mb-6">Our team is happy to address any questions about these terms.</p>
          <a
            href="mailto:pcfixmkm@gmail.com"
            className="inline-flex items-center gap-2 bg-[#7B2FBE] text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-purple-600 transition-colors"
          >
            Contact Us
          </a>
        </div>
      </div>

      <div className="border-t border-white/5 py-8 px-6">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <span className="font-black text-white text-lg tracking-tighter">PCFIX <span className="text-[#7B2FBE]">IT Solutions</span></span>
          <div className="flex gap-6 text-[11px] font-bold uppercase tracking-widest text-gray-500">
            <Link href="/privacy-policy" className="hover:text-[#7B2FBE] transition-colors">Privacy Policy</Link>
            <Link href="/terms-of-service" className="text-[#7B2FBE]">Terms of Service</Link>
            <Link href="/refund-policy" className="hover:text-[#7B2FBE] transition-colors">Refund Policy</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
