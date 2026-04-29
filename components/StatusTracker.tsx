"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Phone, Mail, Clock, MapPin, Search } from "lucide-react";

export default function StatusTracker() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [statusResult, setStatusResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const checkStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setStatusResult(null);
    try {
      const { data, error } = await supabase
        .from("bookings")
        .select("status, created_at, service_needed, device_type")
        .eq("phone_number", phoneNumber)
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) throw error;
      if (data && data.length > 0) {
        setStatusResult(data[0]);
      } else {
        setError("No booking found for this phone number.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch status.");
    } finally {
      setLoading(false);
    }
  };

  const statusColors: Record<string, string> = {
    "Pending": "bg-yellow-100 text-yellow-700",
    "In Progress": "bg-blue-100 text-blue-700",
    "Completed": "bg-green-100 text-green-700",
    "Cancelled": "bg-red-100 text-red-700",
  };

  return (
    <section className="relative z-10 rounded-t-[3rem] -mt-12 py-24 px-4 bg-[#f9fafb] shadow-[0_-20px_40px_rgba(0,0,0,0.03)]" id="track-repair">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-start">

        {/* Status Tracker */}
        <div>
          <span className="inline-block bg-purple-50 text-[#7B2FBE] text-xs font-semibold uppercase tracking-widest px-4 py-2 rounded-full mb-6">
            Track Your Device
          </span>
          <h3 className="text-3xl font-extrabold text-gray-900 mb-2">Repair Status</h3>
          <p className="text-gray-500 text-sm mb-8">Enter your registered phone number to check your booking status.</p>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <form onSubmit={checkStatus} className="flex flex-col gap-4">
              <div className="relative">
                <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={e => setPhoneNumber(e.target.value)}
                  placeholder="Enter registered phone number"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-3.5 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all"
                  suppressHydrationWarning
                />
              </div>
              <button
                disabled={loading}
                className="flex items-center justify-center gap-2 w-full py-3.5 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 shadow-lg shadow-purple-100"
                style={{ background: "#7B2FBE" }}
              >
                <Search size={16} />
                {loading ? "Checking..." : "Check Status"}
              </button>
            </form>

            {error && (
              <p className="text-red-500 text-sm mt-4 flex items-center gap-2">
                <span className="text-red-400">⚠</span> {error}
              </p>
            )}

            {statusResult && (
              <div className="mt-6 p-4 rounded-xl bg-purple-50 border border-purple-100">
                <p className="text-xs text-gray-500 uppercase tracking-widest mb-3">Latest Booking</p>
                <p className="font-semibold text-gray-900 text-sm mb-3">
                  {statusResult.device_type} — {statusResult.service_needed}
                </p>
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${statusColors[statusResult.status] || "bg-gray-100 text-gray-600"}`}>
                  {statusResult.status}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Contact Info */}
        <div>
          <span className="inline-block bg-purple-50 text-[#7B2FBE] text-xs font-semibold uppercase tracking-widest px-4 py-2 rounded-full mb-6">
            Get In Touch
          </span>
          <h3 className="text-3xl font-extrabold text-gray-900 mb-2">Contact Us</h3>
          <p className="text-gray-500 text-sm mb-8">We're here to help. Reach out anytime.</p>

          <div className="space-y-4">
            {[
              { icon: Phone, label: "Phone", value: "+91 80863 26001", href: "tel:+918086326001" },
              { icon: Mail, label: "Email", value: "pcfixmkm@gmail.com", href: "mailto:pcfixmkm@gmail.com" },
              { icon: Clock, label: "Working Hours", value: "Mon – Sat: 10:00 AM – 5:00 PM", href: null },
              { icon: MapPin, label: "Location", value: "Edavannappara, Mundakkulam, Kerala", href: "https://maps.app.goo.gl/Nkmytgw2nypXTmGh7" },
            ].map(({ icon: Icon, label, value, href }) => (
              <div key={label} className="flex items-center gap-4 bg-white border border-gray-100 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
                <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center shrink-0">
                  <Icon size={18} className="text-[#7B2FBE]" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                  {href ? (
                    <a href={href} className="text-gray-900 font-medium text-sm hover:text-[#7B2FBE] transition-colors">{value}</a>
                  ) : (
                    <p className="text-gray-900 font-medium text-sm">{value}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </section>
  );
}
