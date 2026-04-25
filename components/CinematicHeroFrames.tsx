"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";

const FRAME_COUNT = 20;

export default function CinematicHeroFrames() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const frameIndex = useTransform(scrollYProgress, [0, 1], [1, FRAME_COUNT]);

  useEffect(() => {
    const loadedImages: HTMLImageElement[] = [];
    let loadedCount = 0;

    const preload = async () => {
      for (let i = 1; i <= FRAME_COUNT; i++) {
        const img = new Image();
        img.src = `/frames/frame_${i.toString().padStart(2, "0")}.png`;
        img.onload = () => {
          loadedCount++;
          if (loadedCount === 1) {
            // Render first frame as soon as it's ready
            setIsLoading(false);
          }
          if (loadedCount === FRAME_COUNT) {
            setImages(loadedImages);
          }
        };
        loadedImages.push(img);
      }
    };

    preload();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const render = () => {
      const currentIndex = Math.floor(frameIndex.get());
      const image = images[currentIndex - 1] || images[0];
      if (!image) return;

      const canvasWidth = window.innerWidth;
      const canvasHeight = window.innerHeight;
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;

      const scale = Math.max(canvasWidth / image.width, canvasHeight / image.height);
      const x = (canvasWidth - image.width * scale) / 2;
      const y = (canvasHeight - image.height * scale) / 2;

      ctx.clearRect(0, 0, canvasWidth, canvasHeight);
      ctx.drawImage(image, x, y, image.width * scale, image.height * scale);
    };

    const unsubscribe = frameIndex.on("change", render);
    window.addEventListener("resize", render);
    render();

    return () => {
      unsubscribe();
      window.removeEventListener("resize", render);
    };
  }, [images, frameIndex]);

  return (
    <div ref={containerRef} className="relative h-[800vh] bg-[#020202]">
      <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black z-50">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full shadow-[0_0_20px_rgba(0,240,255,0.3)]"
            />
          </div>
        )}
        <canvas ref={canvasRef} className="max-w-full max-h-full" />
        <OverlayContent scrollProgress={scrollYProgress} />
      </div>
    </div>
  );
}

function OverlayContent({ scrollProgress }: { scrollProgress: any }) {
  return (
    <div className="absolute inset-0 pointer-events-none">
      <SceneCard
        progress={scrollProgress}
        range={[0, 0.15]}
        label="Engineering"
        title="Bespoke Architecture"
        desc="Precision-machined matte black panels meet tempered glass perfection."
        align="center"
      />
      <SceneCard
        progress={scrollProgress}
        range={[0.2, 0.4]}
        label="Performance"
        title="Raw Power"
        desc="Synchronised RGB ecosystem driven by tier-1 hardware."
        align="right"
      />
      <SceneCard
        progress={scrollProgress}
        range={[0.45, 0.65]}
        label="Detail"
        title="Every Pixel Matters"
        desc="8K clarity in every component, curated for the elite."
        align="left"
      />
      <SceneCard
        progress={scrollProgress}
        range={[0.7, 1]}
        label="Solution"
        title="PCFIX IT SOLUTIONS"
        desc="The future of premium technology services."
        align="center"
      />
    </div>
  );
}

function SceneCard({ progress, range, label, title, desc, align }: any) {
  const opacity = useTransform(progress, [range[0], range[0] + 0.05, range[1] - 0.05, range[1]], [0, 1, 1, 0]);
  const y = useTransform(progress, [range[0], range[1]], [40, -40]);

  return (
    <motion.div
      style={{ opacity, y }}
      className={`absolute inset-0 flex flex-col justify-center px-12 md:px-32 ${align === "right" ? "items-end text-right" : align === "left" ? "items-start text-left" : "items-center text-center"
        }`}
    >
      <p className="text-primary text-[10px] font-mono tracking-[0.4em] uppercase mb-4">{label}</p>
      <h2 className="text-[clamp(2.2rem,8vw,6rem)] font-black uppercase leading-[0.9] text-white mb-6">
        {title.split(" ").map((word: string, i: number) => (
          <span key={i} className={i === 1 ? "text-primary" : ""}>{word} </span>
        ))}
      </h2>
      <p className="max-w-sm text-white/50 text-sm md:text-base leading-relaxed tracking-wide">
        {desc}
      </p>
    </motion.div>
  );
}
