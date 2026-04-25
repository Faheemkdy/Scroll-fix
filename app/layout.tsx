import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "700", "900"],
});

export const metadata: Metadata = {
  title: "PCFIX IT Solutions - Premium Computer Repair & Sales | Malappuram",
  description: "Expert computer sales, laptop repair, CCTV installation, networking, and printer service in Malappuram, Kerala. Fast turnaround. Genuine parts. Affordable pricing.",
  keywords: "computer repair Malappuram, laptop service Kerala, CCTV installation, networking, printer repair",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${montserrat.variable}`}>
      <body className="antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
