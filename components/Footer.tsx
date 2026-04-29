"use client";

import { useState } from "react";
import { Mail, MapPin, Phone, ArrowRight, ShieldCheck, CheckCircle } from "lucide-react";

const FacebookIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
  </svg>
);

const InstagramIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

const LinkedinIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
    <rect x="2" y="9" width="4" height="12"></rect>
    <circle cx="4" cy="4" r="2"></circle>
  </svg>
);

const TwitterIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path>
  </svg>
);

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
    }
  };

  return (
    <footer id="contact" className="relative z-10 rounded-t-[3rem] -mt-12 bg-[#0A0F1E] text-gray-300 pt-24 pb-10 px-4 overflow-hidden shadow-[0_-20px_40px_rgba(0,0,0,0.3)]">
      {/* Decorative gradient flare */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#7B2FBE]/5 rounded-full blur-[120px] pointer-events-none -mr-48 -mt-48" />
      <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none -ml-24 -mb-24" />

      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-20 relative z-10">
        {/* Column 1: Brand & Bio */}
        <div className="space-y-6">
          <div className="flex flex-col">
            <span className="font-black text-3xl tracking-tighter text-white" style={{ fontFamily: "Arial Black, sans-serif" }}>
              PCFIX <span className="text-[#7B2FBE]">IT</span>
            </span>
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-gray-500 -mt-1 ml-1">Solutions</span>
          </div>
          <p className="text-sm leading-relaxed text-gray-400">
            Mundakkulam's leading destination for expert hardware repair and premium IT solutions. We combine technical excellence with a commitment to customer satisfaction.
          </p>
          <div className="flex items-center gap-3 pt-2">
            <div className="p-2 bg-purple-500/10 rounded-lg border border-purple-500/20">
              <ShieldCheck size={18} className="text-[#7B2FBE]" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Certified Technicians</span>
          </div>
        </div>

        {/* Column 2: Quick Links */}
        <div className="space-y-6">
          <h3 className="text-white font-black text-xs uppercase tracking-[0.2em]">Explore</h3>
          <ul className="space-y-4 text-sm font-bold">
            {[
              { name: 'Home', href: '/#home' },
              { name: 'Services', href: '/#services' },
              { name: 'About Us', href: '/#about' },
              { name: 'Track Status', href: '/#track-repair' },
              { name: 'Book Repair', href: '/#booking-section' },
              { name: 'FAQ', href: '/#faq' }
            ].map((link) => (
              <li key={link.name}>
                <a href={link.href} className="hover:text-[#7B2FBE] transition-colors flex items-center gap-2 group">
                  <ArrowRight size={12} className="opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all text-[#7B2FBE]" />
                  {link.name}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Contact Info */}
        <div className="space-y-6">
          <h3 className="text-white font-black text-xs uppercase tracking-[0.2em]">Contact Us</h3>
          <div className="space-y-5">
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-xl bg-gray-800/50 border border-gray-700/50 flex items-center justify-center shrink-0">
                <Phone size={16} className="text-[#7B2FBE]" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-black text-gray-500 tracking-widest mb-1">Call Anytime</p>
                <p className="text-sm font-bold text-white">+91 80863 26001</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-xl bg-gray-800/50 border border-gray-700/50 flex items-center justify-center shrink-0">
                <Mail size={16} className="text-[#7B2FBE]" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-black text-gray-500 tracking-widest mb-1">Email Us</p>
                <p className="text-sm font-bold text-white">pcfixmkm@gmail.com</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-xl bg-gray-800/50 border border-gray-700/50 flex items-center justify-center shrink-0">
                <MapPin size={16} className="text-[#7B2FBE]" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-black text-gray-500 tracking-widest mb-1">Visit Shop</p>
                <p className="text-sm font-bold text-white">Mundakkulam, Kerala, India</p>
              </div>
            </div>
          </div>
        </div>

        {/* Column 4: Newsletter & Social */}
        <div className="space-y-6">
          <h3 className="text-white font-black text-xs uppercase tracking-[0.2em]">Stay Connected</h3>
          <p className="text-sm text-gray-400">Subscribe to get latest tech tips and service offers.</p>
          {subscribed ? (
            <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/30 rounded-xl px-5 py-3.5">
              <CheckCircle size={18} className="text-green-400 flex-shrink-0" />
              <div>
                <p className="text-green-400 font-black text-xs uppercase tracking-widest">You're subscribed!</p>
                <p className="text-green-600 text-[11px] mt-0.5">Thanks, we'll be in touch.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="relative group">
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Your email address"
                className="w-full bg-gray-800/50 border border-gray-700/50 rounded-xl px-5 py-3 text-sm focus:outline-none focus:border-[#7B2FBE] transition-all"
              />
              <button type="submit" className="absolute right-2 top-2 w-8 h-8 bg-[#7B2FBE] rounded-lg flex items-center justify-center text-white hover:bg-purple-600 transition-colors">
                <ArrowRight size={16} />
              </button>
            </form>
          )}
          <div className="flex items-center gap-3 pt-4">
            {[
              { icon: <InstagramIcon />, href: "https://instagram.com", color: "hover:bg-pink-600" },
              { icon: <FacebookIcon />, href: "https://facebook.com", color: "hover:bg-blue-600" },
              { icon: <LinkedinIcon />, href: "https://linkedin.com", color: "hover:bg-blue-700" },
              { icon: <WhatsAppIcon />, href: "https://wa.me/918086326001", color: "hover:bg-green-500" }
            ].map((social, i) => (
              <a 
                key={i} 
                href={social.href} 
                target="_blank" 
                rel="noopener noreferrer" 
                className={`w-11 h-11 rounded-xl bg-gray-800/50 border border-gray-700/50 flex items-center justify-center text-gray-400 ${social.color} hover:text-white hover:border-transparent transition-all active:scale-95`}
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Bottom */}
      <div className="max-w-7xl mx-auto pt-10 border-t border-gray-800/50 flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">
          &copy; {new Date().getFullYear()} PCFIX IT SOLUTIONS. ENGINEERED FOR EXCELLENCE.
        </p>
        <div className="flex items-center gap-8 text-[11px] font-bold uppercase tracking-widest text-gray-500">
          <a href="/privacy-policy" className="hover:text-[#7B2FBE] transition-colors">Privacy Policy</a>
          <a href="/terms-of-service" className="hover:text-[#7B2FBE] transition-colors">Terms of Service</a>
          <a href="/refund-policy" className="hover:text-[#7B2FBE] transition-colors">Refund Policy</a>
        </div>
      </div>
    </footer>
  );
}
