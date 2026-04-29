"use client";

import { MapPin, Navigation, Clock, Globe } from "lucide-react";

export default function LocationSection() {
  return (
    <section id="location" className="relative z-10 rounded-t-[3rem] -mt-12 py-24 px-4 bg-[#111827] shadow-[0_-20px_40px_rgba(0,0,0,0.2)] overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#7B2FBE]/30 to-transparent" />
      
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          
          {/* Left: Content */}
          <div className="space-y-10 order-2 lg:order-1">
            <div className="space-y-4">
              <h2 className="text-4xl md:text-5xl font-black text-white tracking-tighter">
                Visit Our <span className="text-[#7B2FBE]">Workshop</span>
              </h2>
              <p className="text-gray-400 font-medium leading-relaxed max-w-lg">
                Conveniently located in Mundakkulam, we offer a professional environment for all your hardware diagnostic and repair needs. Walk-ins are always welcome.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                  <MapPin size={24} className="text-[#7B2FBE]" />
                </div>
                <div>
                  <h4 className="text-white font-bold text-sm uppercase tracking-widest">Our Address</h4>
                  <p className="text-gray-400 text-sm mt-1">Mundakkulam, Kondotty<br />Malappuram, Kerala 673638</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <Clock size={24} className="text-blue-400" />
                </div>
                <div>
                  <h4 className="text-white font-bold text-sm uppercase tracking-widest">Working Hours</h4>
                  <p className="text-gray-400 text-sm mt-1">Mon - Sat: 9:30 AM - 7:30 PM<br />Sunday: Closed</p>
                </div>
              </div>
            </div>

            <div className="pt-6">
              <a 
                href="https://www.google.com/maps/dir/?api=1&destination=Mundakkulam+Kerala" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 bg-white text-black px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-[#7B2FBE] hover:text-white transition-all shadow-xl shadow-white/5 active:scale-95 group"
              >
                <Navigation size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                Get Directions
              </a>
            </div>
          </div>

          {/* Right: Map Embed */}
          <div className="order-1 lg:order-2 relative group">
            <div className="absolute -inset-4 bg-gradient-to-tr from-[#7B2FBE]/20 to-blue-500/20 rounded-[3rem] blur-2xl opacity-50 group-hover:opacity-100 transition-opacity" />
            <div className="relative bg-gray-800 rounded-[2.5rem] border border-gray-700 overflow-hidden shadow-2xl h-[450px] w-full">
              {/* Google Maps Iframe */}
              <iframe 
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15655.485122144!2d75.9529!3d11.1444!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ba64e4f5a8a8a8a%3A0x0!2zTXVuZGFra3VsYW0sIEtlcmFsYQ!5e0!3m2!1sen!2sin!4v1714220000000!5m2!1sen!2sin" 
                width="100%" 
                height="100%" 
                style={{ border: 0, filter: 'invert(90%) hue-rotate(180deg) brightness(95%) contrast(90%)' }} 
                allowFullScreen={true} 
                loading="lazy" 
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
              
              {/* Overlay for aesthetic */}
              <div className="absolute inset-0 pointer-events-none border-[12px] border-gray-800 rounded-[2.5rem]" />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
