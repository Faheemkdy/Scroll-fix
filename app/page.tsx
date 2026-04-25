import Navbar from "@/components/Navbar";
import Hero3D from "@/components/Hero3D";
import StatsBar from "@/components/StatsBar";
import AboutSection from "@/components/AboutSection";
import ServicesGrid from "@/components/ServicesGrid";
import WhyChooseUs from "@/components/WhyChooseUs";
import ProcessSteps from "@/components/ProcessSteps";
import StatusTracker from "@/components/StatusTracker";
import BookingForm from "@/components/BookingForm";
import ReviewsSection from "@/components/ReviewsSection";
import FAQ from "@/components/FAQ";
import FinalCTA from "@/components/FinalCTA";
import Footer from "@/components/Footer";
import WhatsAppChat from "@/components/WhatsAppChat";
import {
  WaveDown,
  WaveUp,
  WaveToPurple,
  WaveFromPurple,
  WavePurpleToDark,
} from "@/components/WaveSeparator";

export default function Home() {
  return (
    <main className="w-full bg-white overflow-x-hidden">

      {/* ── Navigation ── */}
      <Navbar />

      {/* ── Hero (white bg) ── */}
      <Hero3D />

      {/* ── Stats Bar (white bg) ── */}
      <StatsBar />

      {/* ── About (white bg) ── */}
      <AboutSection />

      {/* ── Services (light gray #fafafa) ── */}
      <ServicesGrid />

      {/* Wave: light gray → dark navy */}
      <WaveDown fromColor="#fafafa" toColor="#0F172A" />

      {/* ── Why Choose Us (dark #0F172A) ── */}
      <WhyChooseUs />

      {/* Wave: dark navy → white */}
      <WaveUp fromColor="#0F172A" toColor="#ffffff" />

      {/* ── Process Steps (white bg) ── */}
      <ProcessSteps />

      {/* ── Status Tracker (gray bg) ── */}
      <StatusTracker />

      {/* Wave: gray → purple */}
      <WaveToPurple fromColor="#f9fafb" />

      {/* ── Booking Form (purple bg) ── */}
      <BookingForm />

      {/* Wave: purple → light */}
      <WaveFromPurple toColor="#f8f9fa" />

      {/* ── Reviews (light bg) ── */}
      <ReviewsSection />

      {/* ── FAQ (light bg) ── */}
      <FAQ />

      {/* Wave: light → purple for Final CTA */}
      <WaveToPurple fromColor="#f8f9fa" />

      {/* ── Final CTA (purple bg) ── */}
      <FinalCTA />

      {/* Wave: purple → dark footer */}
      <WavePurpleToDark toColor="#111827" />

      {/* ── Footer (dark bg — naturally connected to purple CTA via footer's dark bg) ── */}
      <Footer />

      <WhatsAppChat />
    </main>
  );
}
