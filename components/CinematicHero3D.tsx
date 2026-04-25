"use client";

import React, { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ScrollControls,
  useScroll,
  Scroll,
  Environment,
  ContactShadows,
  PerspectiveCamera,
  Sparkles,
} from "@react-three/drei";
import * as THREE from "three";
import { motion } from "framer-motion";
import RealisticPC from "./RealisticPC";

// ─── Floating Particles ───────────────────────────────────────────────────────
function ParticleField() {
  return (
    <Sparkles
      count={150}
      scale={[12, 10, 8]}
      size={0.6}
      speed={0.15}
      color="#00f0ff"
      opacity={0.3}
    />
  );
}

// ─── Studio Background ────────────────────────────────────────────────────────
function StudioBackground() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#050505" roughness={0.1} metalness={0.5} />
      </mesh>
      <mesh position={[0, 2, -10]}>
        <planeGeometry args={[40, 25]} />
        <meshStandardMaterial color="#030304" roughness={1} />
      </mesh>
    </>
  );
}

// ─── Camera Controller ────────────────────────────────────────────────────────
function CameraController() {
  const scroll = useScroll();
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  const targetPos = useRef(new THREE.Vector3(3.2, 1.2, 8.5));
  const targetLook = useRef(new THREE.Vector3(0, 0, 0));

  useFrame(() => {
    const t = scroll.offset;

    // ── Phase 0: 0-0.2 — Perfect 3/4 Front View & Slow Cinematic Rotate
    if (t < 0.2) {
      const p = t / 0.2;
      targetPos.current.set(
        THREE.MathUtils.lerp(3.2, 1.8, p),
        THREE.MathUtils.lerp(1.2, 0.6, p),
        THREE.MathUtils.lerp(8.5, 6.5, p)
      );
      targetLook.current.set(0, 0, 0);
    }
    // ── Phase 1: 0.2-0.4 — Door opens & move in (Front-left orbit)
    else if (t < 0.4) {
      const p = (t - 0.2) / 0.2;
      targetPos.current.set(
        THREE.MathUtils.lerp(1.8, -1.0, p),
        THREE.MathUtils.lerp(0.6, 0.2, p),
        THREE.MathUtils.lerp(6.5, 3.8, p)
      );
      targetLook.current.set(0.1, -0.05, 0);
    }
    // ── Phase 2: 0.4-0.7 — Deep interior focus (PCFIX Logo)
    else if (t < 0.7) {
      const p = (t - 0.4) / 0.3;
      const ease = 1 - Math.pow(1 - p, 3);
      targetPos.current.set(
        THREE.MathUtils.lerp(-1.0, 0.6, ease),
        THREE.MathUtils.lerp(0.2, 0.5, ease),
        THREE.MathUtils.lerp(3.8, 2.5, ease)
      );
      targetLook.current.set(-0.1, 0.2, 0);
    }
    // ── Phase 3: 0.7-1.0 — Grand pull back reveal
    else {
      const p = (t - 0.7) / 0.3;
      const ease = 1 - Math.pow(1 - p, 3);
      targetPos.current.set(
        THREE.MathUtils.lerp(0.6, 0, ease),
        THREE.MathUtils.lerp(0.5, 0.8, ease),
        THREE.MathUtils.lerp(2.5, 9.5, ease)
      );
      targetLook.current.set(0, 0, 0);
    }

    if (cameraRef.current) {
      // Heavy cinematic easing (0.04 factor)
      cameraRef.current.position.lerp(targetPos.current, 0.04);
      
      // Dolly Zoom Effect
      const targetFOV = THREE.MathUtils.lerp(35, 28, t);
      cameraRef.current.fov = THREE.MathUtils.lerp(cameraRef.current.fov, targetFOV, 0.04);
      cameraRef.current.updateProjectionMatrix();

      const cur = new THREE.Vector3();
      cameraRef.current.getWorldDirection(cur);
      cameraRef.current.lookAt(
        THREE.MathUtils.lerp(cameraRef.current.position.x + cur.x * 5, targetLook.current.x, 0.04),
        THREE.MathUtils.lerp(cameraRef.current.position.y + cur.y * 5, targetLook.current.y, 0.04),
        THREE.MathUtils.lerp(cameraRef.current.position.z + cur.z * 5, targetLook.current.z, 0.04)
      );
    }
  });

  return <PerspectiveCamera ref={cameraRef} makeDefault position={[3.2, 1.2, 8.5]} fov={35} />;
}

// ─── Scene ────────────────────────────────────────────────────────────────────
function Scene() {
  return (
    <>
      <CameraController />
      <fog attach="fog" args={["#010101", 20, 45]} />
      <ambientLight intensity={0.8} />

      {/* Main Studio Key Light */}
      <directionalLight
        position={[5, 10, 5]}
        intensity={2.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />

      {/* Key light — dramatic top-left angle */}
      <spotLight
        position={[-8, 12, 6]}
        angle={0.25}
        penumbra={1}
        intensity={15}
        castShadow
        color="#e6f2ff"
      />
      {/* Cyan fill light */}
      <pointLight position={[5, 4, 3]} color="#00f0ff" intensity={10} distance={20} decay={2} />
      {/* Blue rim light from behind */}
      <pointLight position={[-4, 3, -5]} color="#0044ff" intensity={8} distance={15} decay={2} />
      {/* Top highlight for hardware detail */}
      <pointLight position={[0, 4, 2]} color="#ffffff" intensity={6} distance={10} decay={2} />

      <Suspense fallback={null}>
        <StudioBackground />
        <RealisticPC />
        <Environment preset="studio" />
        <ContactShadows
          position={[0, -2.01, 0]}
          opacity={0.8}
          scale={20}
          blur={2.5}
          far={5}
          color="#000000"
        />
        <ParticleField />
      </Suspense>
    </>
  );
}

// ─── Scroll Overlay HTML ──────────────────────────────────────────────────────
function OverlayContent() {
  return (
    <div className="w-screen font-sans select-none overflow-hidden">
      {/* ── Scene 1: Hero ── */}
      <section className="h-screen flex flex-col items-center justify-center text-center px-4 relative">
        <motion.p
          initial={{ opacity: 0, letterSpacing: "0.8em" }}
          whileInView={{ opacity: 1, letterSpacing: "0.5em" }}
          className="text-primary text-[clamp(10px,1.5vw,14px)] font-mono uppercase mb-6 tracking-[0.5em]"
        >
          Computer Sales • Service • Networking • CCTV • Onsite Support
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          className="text-[clamp(3.5rem,12vw,10rem)] font-black tracking-tighter uppercase leading-[0.82] mb-8 text-white"
        >
          Built for<br />
          <span className="text-primary glow-text">Performance</span>
        </motion.h1>
      </section>

      {/* ── Scene 2: Engineered to Perform ── */}
      <section className="h-[70vh] flex items-center justify-end pr-12 md:pr-32">
        <SceneCard
          label="01 / Performance"
          title={<>Engineered<br /><span className="text-primary">to Perform</span></>}
          desc="Custom thermal solutions meet ultra-high bandwidth hardware."
          align="right"
        />
      </section>

      {/* ── Scene 3: Built with Precision ── */}
      <section className="h-[70vh] flex items-center justify-start pl-12 md:pl-32">
        <SceneCard
          label="02 / Craftsmanship"
          title={<>Built with<br /><span className="text-primary">Precision</span></>}
          desc="Every connection, every component, installed with expert care."
          align="left"
        />
      </section>

      {/* ── Scene 4: Premium Components ── */}
      <section className="h-[70vh] flex items-center justify-end pr-12 md:pr-32">
        <SceneCard
          label="03 / Quality"
          title={<>Premium Components<br /><span className="text-primary">Inside</span></>}
          desc="Tier-1 hardware from the world's most trusted manufacturers."
          align="right"
        />
      </section>

      {/* ── Scene 5: Power You Can Trust ── */}
      <section className="h-[70vh] flex items-center justify-start pl-12 md:pl-32">
        <SceneCard
          label="04 / Reliability"
          title={<>Power You<br /><span className="text-primary">Can Trust</span></>}
          desc="Stable, efficient, and guaranteed to deliver under load."
          align="left"
        />
      </section>

      {/* ── Scene 6: Finale ── */}
      <section className="h-screen flex flex-col items-center justify-center text-center px-4">
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="text-[clamp(2.5rem,9vw,8rem)] font-black uppercase tracking-tighter text-white mb-12 leading-none"
        >
          PCFIX IT<br />
          <span className="text-primary">SOLUTIONS</span>
        </motion.h2>
        <div className="flex gap-6">
          <a href="#booking-section" className="px-12 py-5 bg-primary text-black font-black uppercase tracking-[0.4em] text-xs hover:bg-white transition-all duration-400 shadow-[0_0_50px_rgba(0,240,255,0.4)]">
            Get Started
          </a>
        </div>
      </section>
    </div>
  );
}

function SceneCard({ label, title, desc, align }: { label: string; title: React.ReactNode; desc: string; align: "left" | "right" | "center" }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: align === "right" ? 40 : align === "left" ? -40 : 0 }}
      whileInView={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className={`max-w-sm md:max-w-md ${align === "right" ? "text-right" : "text-left"}`}
    >
      <p className="text-primary text-[10px] font-mono tracking-[0.4em] uppercase mb-4">{label}</p>
      <h2 className="text-[clamp(2.2rem,5vw,4.5rem)] font-black uppercase leading-[0.9] text-white mb-5">{title}</h2>
      <div className={`h-0.5 w-12 bg-primary mb-5 shadow-[0_0_10px_rgba(0,240,255,0.8)] ${align === "right" ? "ml-auto" : ""}`} />
      <p className="text-white/50 text-sm md:text-base leading-relaxed tracking-wide">{desc}</p>
    </motion.div>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────────────
export default function CinematicHero3D() {
  return (
    <div className="relative w-full h-[500vh] bg-[#020202]" id="cinematic-hero">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <Suspense fallback={null}>
          <Canvas
            shadows
            dpr={[1, 2]}
            gl={{
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.4,
              outputColorSpace: THREE.SRGBColorSpace,
            }}
          >
            <ScrollControls pages={5} damping={0.2}>
              <Scene />
              <Scroll html>
                <OverlayContent />
              </Scroll>
            </ScrollControls>
          </Canvas>
        </Suspense>
      </div>
    </div>
  );
}
