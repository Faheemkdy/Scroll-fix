"use client";

// Wave separator components for smooth section transitions
// Usage: Place at the bottom of the preceding section or top of the next

/** Light → Dark wave (e.g., Services → WhyChooseUs) */
export function WaveDown({ fromColor = "#fafafa", toColor = "#0F172A" }: { fromColor?: string; toColor?: string }) {
  return (
    <div style={{ background: toColor, position: "relative", zIndex: 10, marginTop: "-1px" }}>
      <svg viewBox="0 0 1440 100" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "100px" }}>
        <path d="M0,0 C480,100 960,100 1440,0 L1440,0 L0,0 Z" fill={fromColor} />
      </svg>
    </div>
  );
}

/** Dark → Light wave (e.g., WhyChooseUs → ProcessSteps) */
export function WaveUp({ fromColor = "#0F172A", toColor = "#ffffff" }: { fromColor?: string; toColor?: string }) {
  return (
    <div style={{ background: toColor, position: "relative", zIndex: 10, marginTop: "-1px" }}>
      <svg viewBox="0 0 1440 100" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "100px" }}>
        <path d="M0,100 C480,0 960,0 1440,100 L1440,100 L0,100 Z" fill={fromColor} />
      </svg>
    </div>
  );
}

/** Light → Purple gradient bridge */
export function WaveToPurple({ fromColor = "#ffffff" }: { fromColor?: string }) {
  return (
    <div style={{ background: "linear-gradient(135deg, #7B2FBE, #4c1d95)", position: "relative", zIndex: 10, marginTop: "-1px" }}>
      <svg viewBox="0 0 1440 100" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "100px" }}>
        <path d="M0,0 C480,120 960,-20 1440,60 L1440,0 L0,0 Z" fill={fromColor} />
      </svg>
    </div>
  );
}

/** Purple → Light wave */
export function WaveFromPurple({ toColor = "#f8f9fa" }: { toColor?: string }) {
  return (
    <div style={{ background: toColor, position: "relative", zIndex: 10, marginTop: "-1px" }}>
      <svg viewBox="0 0 1440 100" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "100px" }}>
        <path d="M0,0 C480,100 960,100 1440,0 L1440,100 L0,100 Z" fill="url(#purpleGradFooter)" />
        <defs>
          <linearGradient id="purpleGradFooter" x1="0" y1="0" x2="1" y2="0">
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
    <div style={{ background: toColor, position: "relative", zIndex: 10, marginTop: "-1px" }}>
      <svg viewBox="0 0 1440 100" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "100px" }}>
        <path d="M0,0 C480,100 960,100 1440,0 L1440,0 L0,0 Z" fill="#7B2FBE" />
      </svg>
    </div>
  );
}
