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
import LocationSection from "@/components/LocationSection";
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
      <Navbar />
      <Hero3D />
      <StatsBar />
      <AboutSection />
      <ServicesGrid />
      <WhyChooseUs />
      <ProcessSteps />
      <StatusTracker />
      <BookingForm />
      <ReviewsSection />
      <FAQ />
      <FinalCTA />
      <LocationSection />
      <Footer />
      <WhatsAppChat />
    </main>
  );
}
