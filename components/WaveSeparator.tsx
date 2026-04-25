"use client";

// Wave separator components for smooth section transitions
// Usage: Place at the bottom of the preceding section or top of the next

/** Light → Dark wave (e.g., Services → WhyChooseUs) */
export function WaveDown({ fromColor = "#fafafa", toColor = "#0F172A" }: { fromColor?: string; toColor?: string }) {
  return (
    <div style={{ background: toColor, marginTop: "-2px" }}>
      <svg viewBox="0 0 1440 80" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "80px" }}>
        <path d="M0,40 C360,80 1080,0 1440,40 L1440,0 L0,0 Z" fill={fromColor} />
      </svg>
    </div>
  );
}

/** Dark → Light wave (e.g., WhyChooseUs → ProcessSteps) */
export function WaveUp({ fromColor = "#0F172A", toColor = "#ffffff" }: { fromColor?: string; toColor?: string }) {
  return (
    <div style={{ background: toColor, marginTop: "-2px" }}>
      <svg viewBox="0 0 1440 80" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "80px" }}>
        <path d="M0,40 C360,0 1080,80 1440,40 L1440,80 L0,80 Z" fill={fromColor} />
      </svg>
    </div>
  );
}

/** Light → Purple gradient bridge */
export function WaveToPurple({ fromColor = "#ffffff" }: { fromColor?: string }) {
  return (
    <div style={{ background: "linear-gradient(135deg, #7B2FBE, #4c1d95)", marginTop: "-2px" }}>
      <svg viewBox="0 0 1440 80" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "80px" }}>
        <path d="M0,60 C480,0 960,80 1440,20 L1440,0 L0,0 Z" fill={fromColor} />
      </svg>
    </div>
  );
}

/** Purple → Light wave */
export function WaveFromPurple({ toColor = "#f8f9fa" }: { toColor?: string }) {
  return (
    <div style={{ background: toColor, marginTop: "-2px" }}>
      <svg viewBox="0 0 1440 80" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "80px" }}>
        <path d="M0,20 C480,80 960,0 1440,60 L1440,80 L0,80 Z" fill="url(#purpleGrad)" />
        <defs>
          <linearGradient id="purpleGrad" x1="0" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox">
            <stop offset="0%" stopColor="#7B2FBE" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

/** Purple → Dark wave (Booking → Reviews being light, then to FAQ/dark CTA) */
export function WavePurpleToDark({ toColor = "#0F172A" }: { toColor?: string }) {
  return (
    <div style={{ background: toColor, marginTop: "-2px" }}>
      <svg viewBox="0 0 1440 80" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "80px" }}>
        <path d="M0,40 C360,80 1080,0 1440,40 L1440,0 L0,0 Z" fill="#7B2FBE" />
      </svg>
    </div>
  );
}
