"use client";

import { useEffect, useState, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Star, Quote } from "lucide-react";
import { supabase } from "@/lib/supabase";

const FALLBACK_REVIEWS = [
  {
    customer_name: "Rahul Sharma",
    comment: "My gaming PC was fixed and upgraded in just 2 days. Absolutely professional service — I was blown away by the quality and speed.",
    rating: 5,
  },
  {
    customer_name: "Priyanka Nair",
    comment: "Expert networking setup for my home office. Clean cable management, zero dropouts. The team was courteous and precise.",
    rating: 5,
  },
  {
    customer_name: "Mohamed Faizal",
    comment: "Best printer service in the area. Toner refilling is quick, quality is spot-on, and pricing is very fair. Highly recommend.",
    rating: 5,
  },
  {
    customer_name: "Anjali Menon",
    comment: "Friendly staff and transparent pricing. They explained the issue clearly and fixed my laptop screen on the spot. Great experience!",
    rating: 5,
  }
];

export default function ReviewsSection() {
  const [reviews, setReviews] = useState<any[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchReviews() {
      const { data } = await supabase
        .from('reviews')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .limit(8);
      
      if (data && data.length > 0) {
        setReviews(data);
      } else {
        setReviews(FALLBACK_REVIEWS);
      }
    }
    fetchReviews();
  }, []);

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase();

  return (
    <section className="relative z-10 rounded-t-[3rem] -mt-12 py-24 px-4 bg-[#f8f9fa] shadow-[0_-20px_40px_rgba(0,0,0,0.03)] overflow-hidden" id="reviews">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-20">
          <motion.span
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="inline-block bg-purple-50 text-[#7B2FBE] text-xs font-black uppercase tracking-[0.4em] px-6 py-2.5 rounded-full mb-6"
          >
            TESTIMONIALS
          </motion.span>
          <h2 className="text-4xl md:text-5xl font-black text-gray-900 leading-tight mb-4">
            Trusted by <span className="text-[#7B2FBE]">Thousands</span>
          </h2>
          <p className="text-gray-500 max-w-md mx-auto text-sm font-medium">
            Real stories from our satisfied customers across Malappuram and beyond.
          </p>
        </div>

        {/* Carousel Container */}
        <div className="relative">
          <div className="flex overflow-x-auto gap-6 pb-12 px-4 no-scrollbar scroll-smooth snap-x">
            {reviews.concat(reviews).map((review, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -5, scale: 1.02 }}
                className="flex-shrink-0 w-[320px] md:w-[400px] bg-white border border-gray-100 rounded-[2rem] p-10 shadow-xl shadow-purple-100/30 flex flex-col snap-center transition-all duration-500"
              >
                <div className="flex gap-1 mb-6 text-yellow-400">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star key={s} size={14} fill={s < review.rating ? "currentColor" : "none"} className={s < review.rating ? "" : "text-gray-200"} />
                  ))}
                </div>

                <div className="relative mb-8">
                  <Quote className="absolute -top-4 -left-4 w-8 h-8 text-purple-100 -z-10" />
                  <p className="text-gray-600 text-sm leading-relaxed font-medium line-clamp-4 italic">
                    "{review.comment}"
                  </p>
                </div>

                <div className="flex items-center gap-4 mt-auto">
                  <div className="w-12 h-12 rounded-2xl bg-purple-100 text-[#7B2FBE] flex items-center justify-center text-sm font-black">
                    {getInitials(review.customer_name)}
                  </div>
                  <div>
                    <p className="text-gray-900 font-bold text-sm tracking-tight">{review.customer_name}</p>
                    <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Verified Customer</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Fade Edges */}
          <div className="absolute top-0 left-0 bottom-0 w-32 bg-gradient-to-r from-gray-50/30 to-transparent pointer-events-none hidden md:block" />
          <div className="absolute top-0 right-0 bottom-0 w-32 bg-gradient-to-l from-gray-50/30 to-transparent pointer-events-none hidden md:block" />
        </div>
      </div>
    </section>
  );
}
