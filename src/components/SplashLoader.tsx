import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

type SplashPhase = "enter" | "charge" | "burst" | "reveal" | "exit";

interface SplashLoaderProps {
  onComplete: () => void;
}

interface BurstParticle {
  id: number;
  angle: number;
  distance: number;
  size: number;
  color: string;
  shape: "circle" | "pill" | "diamond";
  duration: number;
  delay: number;
}

const LOGO_SRC = "/assets/searchcourse-logo-transparent.png";

// Pre-computed radial burst particles in the exact SearchCourse palette
const BURST_PARTICLES: BurstParticle[] = [
  { id: 0, angle: -90, distance: 118, size: 10, color: "#4285F4", shape: "pill", duration: 0.56, delay: 0 },
  { id: 1, angle: -58, distance: 142, size: 9, color: "#EA4335", shape: "circle", duration: 0.62, delay: 0.02 },
  { id: 2, angle: -26, distance: 128, size: 11, color: "#FBBC05", shape: "diamond", duration: 0.54, delay: 0.01 },
  { id: 3, angle: 8, distance: 150, size: 8, color: "#34A853", shape: "pill", duration: 0.6, delay: 0.03 },
  { id: 4, angle: 40, distance: 122, size: 10, color: "#4285F4", shape: "circle", duration: 0.52, delay: 0 },
  { id: 5, angle: 74, distance: 136, size: 8, color: "#101828", shape: "diamond", duration: 0.58, delay: 0.02 },
  { id: 6, angle: 106, distance: 115, size: 9, color: "#EA4335", shape: "pill", duration: 0.55, delay: 0.01 },
  { id: 7, angle: 138, distance: 140, size: 11, color: "#FBBC05", shape: "circle", duration: 0.62, delay: 0 },
  { id: 8, angle: 168, distance: 124, size: 8, color: "#34A853", shape: "diamond", duration: 0.54, delay: 0.02 },
  { id: 9, angle: 198, distance: 148, size: 10, color: "#4285F4", shape: "pill", duration: 0.6, delay: 0.01 },
  { id: 10, angle: 228, distance: 118, size: 8, color: "#EA4335", shape: "circle", duration: 0.5, delay: 0.03 },
  { id: 11, angle: 256, distance: 138, size: 10, color: "#FBBC05", shape: "pill", duration: 0.57, delay: 0 },
  { id: 12, angle: -42, distance: 92, size: 6, color: "#101828", shape: "circle", duration: 0.44, delay: 0.01 },
  { id: 13, angle: 122, distance: 96, size: 6, color: "#34A853", shape: "circle", duration: 0.46, delay: 0.02 },
];

// High-tension flickering sparks around the lens bezel near detonation
const STRESS_SPARKS = [
  { id: 0, angle: -135, radius: 74 },
  { id: 1, angle: -75, radius: 78 },
  { id: 2, angle: -20, radius: 75 },
  { id: 3, angle: 35, radius: 79 },
  { id: 4, angle: 145, radius: 76 },
  { id: 5, angle: 195, radius: 73 },
];

const CHARGE_DURATION_MS = 1650;
const ENTER_DURATION_MS = 480;

export const SplashLoader: React.FC<SplashLoaderProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<SplashPhase>("enter");
  const [logoFailed, setLogoFailed] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const shakeWrapperRef = useRef<HTMLDivElement>(null);
  const pressureRingRef = useRef<HTMLDivElement>(null);
  const pressureCoreRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const stageKickRef = useRef<HTMLDivElement>(null);
  const sparksRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const finish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setIsExiting(true);
    setPhase("exit");
    const t = window.setTimeout(() => {
      onComplete();
    }, 460);
    timersRef.current.push(t);
  };

  useEffect(() => {
    // Preload attached high-resolution logo immediately
    const preload = new Image();
    preload.src = LOGO_SRC;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setPhase("reveal");
      const t = window.setTimeout(() => finish(), 1100);
      timersRef.current.push(t);
      return () => {
        timersRef.current.forEach((id) => window.clearTimeout(id));
      };
    }

    // Lock body scroll during splash
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Phase 1 -> Phase 2 (Enter -> Charge / Accelerating Bomb Shake)
    const tCharge = window.setTimeout(() => {
      setPhase("charge");
      const startTime = performance.now();

      const animateCharge = (now: number) => {
        const elapsed = now - startTime;
        const p = Math.min(elapsed / CHARGE_DURATION_MS, 1);

        // Smoothly accelerating curve like an unstable ticking bomb
        const intensity = Math.pow(p, 2.15);

        // Accelerating phase angle: integrates frequency from ~6 Hz to ~44 Hz
        const freqPhase = (elapsed / 1000) * (6 + 38 * intensity) * Math.PI * 2;
        const ampX = 1.5 + 13.5 * intensity;
        const ampY = 1.2 + 10.5 * intensity;
        const ampRot = 1.2 + 11.5 * intensity;

        const tx = Math.sin(freqPhase) * ampX + Math.sin(freqPhase * 2.31) * (ampX * 0.28);
        const ty = Math.cos(freqPhase * 1.17) * ampY + Math.sin(freqPhase * 1.93) * (ampY * 0.22);
        const rot = -10 + Math.sin(freqPhase * 0.94 + 0.6) * ampRot;

        // Swelling scale before pop (1.0 -> 1.25)
        const swell = 1 + 0.25 * Math.pow(p, 1.8);

        if (shakeWrapperRef.current) {
          shakeWrapperRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${swell.toFixed(3)})`;
        }

        // Synchronized contact shadow wobble
        if (shadowRef.current) {
          const sx = 1 + 0.24 * Math.pow(p, 1.6);
          const so = 0.14 + 0.12 * intensity;
          shadowRef.current.style.transform = `translate3d(${(tx * 0.5).toFixed(2)}px, 0, 0) scaleX(${sx.toFixed(3)})`;
          shadowRef.current.style.opacity = so.toFixed(3);
        }

        // Color ramp: Google Blue (#4285F4) -> Amber (#FBBC05) -> Coral Red (#EA4335)
        let r: number, g: number, b: number;
        if (p < 0.58) {
          const k = p / 0.58;
          r = Math.round(66 + (251 - 66) * k);
          g = Math.round(133 + (188 - 133) * k);
          b = Math.round(244 + (5 - 244) * k);
        } else {
          const k = (p - 0.58) / 0.42;
          r = Math.round(251 + (234 - 251) * k);
          g = Math.round(188 + (67 - 188) * k);
          b = Math.round(5 + (53 - 5) * k);
        }

        if (pressureCoreRef.current) {
          const coreOpacity = 0.08 + 0.55 * Math.pow(p, 1.5);
          pressureCoreRef.current.style.opacity = coreOpacity.toFixed(3);
          pressureCoreRef.current.style.background = `radial-gradient(circle, rgba(${r},${g},${b},0.85) 0%, rgba(${r},${g},${b},0.28) 55%, rgba(${r},${g},${b},0) 100%)`;
        }

        if (pressureRingRef.current) {
          const pulse = 0.5 + 0.5 * Math.sin(freqPhase * 0.55);
          const ringScale = 0.96 + 0.28 * intensity + 0.06 * pulse * intensity;
          const ringOpacity = (0.12 + 0.65 * Math.pow(p, 1.4)) * (0.65 + 0.35 * pulse);
          pressureRingRef.current.style.opacity = ringOpacity.toFixed(3);
          pressureRingRef.current.style.borderColor = `rgb(${r},${g},${b})`;
          pressureRingRef.current.style.transform = `scale(${ringScale.toFixed(3)})`;
        }

        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
          progressBarRef.current.style.backgroundColor = `rgb(${r},${g},${b})`;
        }

        if (sparksRef.current) {
          const sparkOpacity = p > 0.62 ? ((p - 0.62) / 0.38) * (0.55 + 0.45 * Math.sin(freqPhase * 0.8)) : 0;
          sparksRef.current.style.opacity = sparkOpacity.toFixed(3);
          sparksRef.current.style.transform = `rotate(${(p * 38).toFixed(1)}deg) scale(${(0.95 + 0.22 * intensity).toFixed(3)})`;
        }

        if (p < 1) {
          rafRef.current = window.requestAnimationFrame(animateCharge);
        } else {
          // Reset shake transform right as detonation fires
          if (shakeWrapperRef.current) {
            shakeWrapperRef.current.style.transform = "translate3d(0,0,0) rotate(0deg) scale(1)";
          }
          if (pressureCoreRef.current) pressureCoreRef.current.style.opacity = "0";
          if (pressureRingRef.current) pressureRingRef.current.style.opacity = "0";
          if (sparksRef.current) sparksRef.current.style.opacity = "0";
          if (shadowRef.current) {
            shadowRef.current.style.transform = "translate3d(0,0,0) scaleX(1)";
            shadowRef.current.style.opacity = "0.14";
          }

          // Phase 3: The little "Botto" (Pop!)
          setPhase("burst");

          // Subtle micro screen kick for punchy tactile impact
          if (stageKickRef.current) {
            stageKickRef.current.style.transform = "translate3d(0, -4px, 0) scale(1.015)";
            const kick1 = window.setTimeout(() => {
              if (stageKickRef.current) {
                stageKickRef.current.style.transform = "translate3d(0, 2px, 0) scale(0.996)";
              }
            }, 65);
            const kick2 = window.setTimeout(() => {
              if (stageKickRef.current) {
                stageKickRef.current.style.transform = "translate3d(0, 0, 0) scale(1)";
              }
            }, 135);
            timersRef.current.push(kick1, kick2);
          }

          // Phase 4: Logo slides in right alongside the magnifying glass on the pop
          const tReveal = window.setTimeout(() => {
            setPhase("reveal");
          }, 95);

          // Phase 5: Hold clean lockup so user savors it, then fade smoothly into app
          const tExit = window.setTimeout(() => {
            finish();
          }, 1520);

          timersRef.current.push(tReveal, tExit);
        }
      };

      rafRef.current = window.requestAnimationFrame(animateCharge);
    }, ENTER_DURATION_MS);

    timersRef.current.push(tCharge);

    return () => {
      document.body.style.overflow = prevOverflow;
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const isRevealed = phase === "reveal" || phase === "exit";
  const isBursting = phase === "burst" || phase === "reveal";

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label="Caricamento SearchCourse"
      initial={{ opacity: 1 }}
      animate={{
        opacity: isExiting ? 0 : 1,
        scale: isExiting ? 1.025 : 1,
      }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F8F9FA] overflow-hidden select-none px-4"
    >
      {/* Subtle radial spotlight behind the foreground lens */}
      <motion.div
        aria-hidden="true"
        animate={{
          opacity: phase === "charge" ? 0.95 : isRevealed ? 0.45 : 0.6,
          scale: phase === "burst" ? 1.35 : 1,
        }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="pointer-events-none absolute w-[480px] h-[480px] sm:w-[620px] sm:h-[620px] rounded-full bg-[radial-gradient(circle,rgba(66,133,244,0.10)_0%,rgba(251,188,5,0.04)_45%,rgba(248,249,250,0)_72%)]"
      />

      {/* Main Impact Stage */}
      <div
        ref={stageKickRef}
        className="relative flex flex-col items-center justify-center transition-transform duration-100 ease-out"
      >
        {/* Horizontal Brand Lockup Row: Magnifying Glass + Attached High-Res SearchCourse Wordmark */}
        <motion.div
          layout
          transition={{ type: "spring", stiffness: 250, damping: 26, mass: 0.9 }}
          className="relative flex items-center justify-center"
        >
          {/* Magnifying Glass Foreground Unit */}
          <motion.div
            layout
            initial={{ scale: 0.18, opacity: 0, rotate: -28 }}
            animate={
              phase === "enter"
                ? { scale: 1, opacity: 1, rotate: -10 }
                : phase === "charge"
                ? { scale: 1, opacity: 1, rotate: 0 }
                : phase === "burst"
                ? {
                    scale: [1.36, 0.86, 1.04],
                    opacity: 1,
                    rotate: [8, -8, -4],
                  }
                : { scale: 0.62, opacity: 1, rotate: -6 }
            }
            transition={
              phase === "enter"
                ? { type: "spring", stiffness: 290, damping: 17, mass: 0.85 }
                : phase === "burst"
                ? { duration: 0.34, times: [0, 0.55, 1], ease: [0.16, 1, 0.3, 1] }
                : { type: "spring", stiffness: 260, damping: 24, mass: 0.85 }
            }
            className="relative flex items-center justify-center shrink-0 z-20 will-change-transform"
          >
            {/* Expanding Shockwave Rings & Burst Particles anchored to the exact lens center (41.67%, 41.67%) */}
            <AnimatePresence>
              {isBursting && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[41.67%] top-[41.67%] w-0 h-0 flex items-center justify-center"
                >
                  {/* White/Amber Pop Core Flash */}
                  <motion.div
                    initial={{ scale: 0.25, opacity: 0.95 }}
                    animate={{ scale: 1.75, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.26, ease: "easeOut" }}
                    className="absolute w-28 h-28 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,1)_0%,rgba(251,188,5,0.65)_40%,rgba(66,133,244,0)_75%)]"
                  />

                  {/* Primary Blue Shockwave Ring */}
                  <motion.div
                    initial={{ scale: 0.38, opacity: 0.9 }}
                    animate={{ scale: 2.55, opacity: 0 }}
                    transition={{ duration: 0.54, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute w-28 h-28 rounded-full border-[3px] border-[#4285F4]"
                  />

                  {/* Secondary Warm Gold Shockwave Ring */}
                  <motion.div
                    initial={{ scale: 0.32, opacity: 0.85 }}
                    animate={{ scale: 2.05, opacity: 0 }}
                    transition={{ duration: 0.44, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute w-28 h-28 rounded-full border-2 border-[#FBBC05]"
                  />

                  {/* Radial Spark / Confetti Particles */}
                  {BURST_PARTICLES.map((pt) => {
                    const rad = (pt.angle * Math.PI) / 180;
                    const dx = Math.cos(rad) * pt.distance;
                    const dy = Math.sin(rad) * pt.distance;
                    return (
                      <motion.span
                        key={pt.id}
                        initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: pt.angle }}
                        animate={{ x: dx, y: dy, scale: 0, opacity: 0, rotate: pt.angle + 55 }}
                        transition={{
                          duration: pt.duration,
                          delay: pt.delay,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        style={{
                          width: pt.shape === "pill" ? pt.size * 1.9 : pt.size,
                          height: pt.shape === "pill" ? pt.size * 0.65 : pt.size,
                          backgroundColor: pt.color,
                          borderRadius: pt.shape === "diamond" ? "2px" : "9999px",
                        }}
                        className="absolute will-change-transform"
                      />
                    );
                  })}
                </div>
              )}
            </AnimatePresence>

            {/* 60fps Imperative Bomb-Shake Wrapper */}
            <div ref={shakeWrapperRef} className="relative will-change-transform">
              {/* Outer Tense Pressure Halo anchored precisely at lens center */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-[41.67%] top-[41.67%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
              >
                <div
                  ref={pressureRingRef}
                  className="w-[78px] h-[78px] sm:w-[88px] sm:h-[88px] rounded-full border-[2.5px] opacity-0 will-change-transform"
                />
              </div>

              {/* Flickering Heat / Stress Ticks right before detonation */}
              <div
                ref={sparksRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-[41.67%] top-[41.67%] opacity-0 will-change-transform"
              >
                {STRESS_SPARKS.map((s) => {
                  const rad = (s.angle * Math.PI) / 180;
                  const x = Math.cos(rad) * s.radius;
                  const y = Math.sin(rad) * s.radius;
                  return (
                    <span
                      key={s.id}
                      style={{
                        transform: `translate(${x}px, ${y}px) rotate(${s.angle}deg)`,
                      }}
                      className="absolute -left-2 -top-0.5 block w-3.5 h-1 rounded-full bg-[#EA4335]"
                    />
                  );
                })}
              </div>

              {/* Dynamic Internal Glass Pressure Glow centered inside lens glass */}
              <div
                ref={pressureCoreRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-[41.67%] top-[41.67%] -translate-x-1/2 -translate-y-1/2 w-[58px] h-[58px] sm:w-[66px] sm:h-[66px] rounded-full opacity-0 z-10"
              />

              {/* Composite Multi-Part Vector Magnifying Glass */}
              <svg
                viewBox="0 0 132 132"
                className="w-[106px] h-[106px] sm:w-[118px] sm:h-[118px] overflow-visible drop-shadow-[0_12px_20px_rgba(16,24,40,0.16)]"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="sc-glass-fill" x1="15%" y1="10%" x2="85%" y2="90%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
                    <stop offset="48%" stopColor="#EBF3FE" stopOpacity="0.88" />
                    <stop offset="100%" stopColor="#CFE0FC" stopOpacity="0.85" />
                  </linearGradient>
                  <linearGradient id="sc-rim-metal" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1E293B" />
                    <stop offset="50%" stopColor="#101828" />
                    <stop offset="100%" stopColor="#0B1120" />
                  </linearGradient>
                  <linearGradient id="sc-rim-bevel" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#64748B" />
                    <stop offset="45%" stopColor="#334155" />
                    <stop offset="100%" stopColor="#1E293B" />
                  </linearGradient>
                  <linearGradient id="sc-handle-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#334155" />
                    <stop offset="42%" stopColor="#101828" />
                    <stop offset="100%" stopColor="#0F172A" />
                  </linearGradient>
                  <linearGradient id="sc-collar-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#4285F4" />
                    <stop offset="50%" stopColor="#34A853" />
                    <stop offset="100%" stopColor="#FBBC05" />
                  </linearGradient>
                </defs>

                {/* Ergonomic Handle (rotated bottom-right) */}
                <g transform="rotate(45 55 55)">
                  {/* Metallic Ferrule Neck */}
                  <rect x="97" y="47" width="10" height="16" rx="2.5" fill="#475569" />
                  {/* Colored Brand Collar Ring */}
                  <rect x="103" y="46.2" width="4.5" height="17.6" rx="2" fill="url(#sc-collar-grad)" />
                  {/* Handle Main Shaft */}
                  <rect x="107" y="45" width="44" height="20" rx="10" fill="url(#sc-handle-grad)" />
                  {/* Top Specular Edge Highlight on Handle */}
                  <rect x="111" y="48.5" width="35" height="3.2" rx="1.6" fill="#64748B" fillOpacity="0.48" />
                  {/* End Cap Dot */}
                  <circle cx="141" cy="55" r="2.2" fill="#94A3B8" fillOpacity="0.4" />
                </g>

                {/* Outer Metallic Rim Ring */}
                <circle cx="55" cy="55" r="45" fill="url(#sc-rim-metal)" />
                {/* Inner Bevel Rim */}
                <circle cx="55" cy="55" r="39.5" fill="none" stroke="url(#sc-rim-bevel)" strokeWidth="2.5" />
                {/* Optical Glass Dome */}
                <circle cx="55" cy="55" r="36.5" fill="url(#sc-glass-fill)" />
                {/* Subtle Inner Rim Vignette */}
                <circle cx="55" cy="55" r="35.5" fill="none" stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1.5" />

                {/* Multi-Color Arc Hint inside Rim (Echoes the SearchCourse wordmark) */}
                <path
                  d="M 27 36 A 34 34 0 0 1 56 21"
                  fill="none"
                  stroke="#4285F4"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeOpacity="0.7"
                />
                <path
                  d="M 62 22 A 34 34 0 0 1 83 37"
                  fill="none"
                  stroke="#EA4335"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeOpacity="0.65"
                />
                <path
                  d="M 85 69 A 34 34 0 0 1 56 89"
                  fill="none"
                  stroke="#FBBC05"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeOpacity="0.6"
                />
                <path
                  d="M 48 89 A 34 34 0 0 1 25 71"
                  fill="none"
                  stroke="#34A853"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeOpacity="0.6"
                />

                {/* Crisp Specular Glass Reflection Arcs */}
                <path
                  d="M 33 44 C 35 33, 45 27, 56 29"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="4.6"
                  strokeLinecap="round"
                  strokeOpacity="0.92"
                />
                <circle cx="34" cy="52" r="2.7" fill="#FFFFFF" fillOpacity="0.88" />
                <path
                  d="M 63 79 C 71 76, 76 70, 78 63"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeOpacity="0.58"
                />

                {/* Sweeping Glint Sparkle on Reveal */}
                <motion.g
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={
                    isRevealed
                      ? { opacity: [0, 1, 0.85], scale: [0.4, 1.15, 0.95] }
                      : { opacity: 0, scale: 0.4 }
                  }
                  transition={{ duration: 0.45, delay: 0.08 }}
                  transform="translate(74, 34)"
                >
                  <path
                    d="M 0 -7 L 1.8 -1.8 L 7 0 L 1.8 1.8 L 0 7 L -1.8 1.8 L -7 0 L -1.8 -1.8 Z"
                    fill="#FFFFFF"
                  />
                </motion.g>
              </svg>
            </div>
          </motion.div>

          {/* Attached High-Resolution SearchCourse Logo — Appears right beside the lens on the pop */}
          <AnimatePresence>
            {isRevealed && (
              <motion.div
                initial={{ opacity: 0, x: -24, width: 0, clipPath: "inset(0 100% 0 0)" }}
                animate={{
                  opacity: 1,
                  x: 0,
                  width: "auto",
                  clipPath: "inset(0 0% 0 0)",
                }}
                transition={{
                  duration: 0.52,
                  ease: [0.16, 1, 0.3, 1],
                  width: { duration: 0.44, ease: [0.16, 1, 0.3, 1] },
                }}
                className="relative flex items-center pl-1 sm:pl-2 -ml-3 sm:-ml-4 overflow-hidden z-10"
              >
                {/* Transparent background-free SearchCourse wordmark (595x76 alpha-matted PNG) */}
                {!logoFailed ? (
                  <div className="relative w-[225px] sm:w-[320px] md:w-[388px] aspect-[595/76] shrink-0">
                    <img
                      src={LOGO_SRC}
                      alt="SearchCourse"
                      referrerPolicy="no-referrer"
                      loading="eager"
                      decoding="sync"
                      onError={() => setLogoFailed(true)}
                      className="w-full h-full object-contain block pointer-events-none select-none"
                    />
                    {/* Alpha-masked sheen gliding strictly across the letters (never across background) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                      style={{
                        WebkitMaskImage: `url(${LOGO_SRC})`,
                        WebkitMaskSize: "contain",
                        WebkitMaskRepeat: "no-repeat",
                        WebkitMaskPosition: "center",
                        maskImage: `url(${LOGO_SRC})`,
                        maskSize: "contain",
                        maskRepeat: "no-repeat",
                        maskPosition: "center",
                      }}
                    >
                      <motion.div
                        initial={{ x: "-120%", opacity: 0.75 }}
                        animate={{ x: "220%", opacity: 0 }}
                        transition={{ duration: 0.85, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/80 to-transparent skew-x-[-18deg]"
                      />
                    </div>
                  </div>
                ) : (
                  /* Crisp vector fallback matching exact extracted hex colors */
                  <div className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight whitespace-nowrap shrink-0 leading-none">
                    <span className="text-[#4285F4]">S</span>
                    <span className="text-[#EA4335]">e</span>
                    <span className="text-[#FBBC05]">a</span>
                    <span className="text-[#4285F4]">r</span>
                    <span className="text-[#34A853]">c</span>
                    <span className="text-[#EA4335]">h</span>
                    <span className="text-[#101828]">Course</span>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Grounded Contact Shadow beneath the lens (shakes synchronously before pop) */}
        <motion.div
          aria-hidden="true"
          animate={{ opacity: isRevealed ? 0 : 1 }}
          transition={{ duration: 0.25 }}
          className="mt-1 flex justify-center h-4"
        >
          <div
            ref={shadowRef}
            className="w-20 h-3 rounded-full bg-[#101828]/15 blur-[5px] will-change-transform"
          />
        </motion.div>

        {/* Minimal Tension / Progress Hairline OR Quiet Tagline on Reveal */}
        <div className="h-9 flex items-center justify-center mt-2">
          {!isRevealed ? (
            <div className="w-36 sm:w-44 h-[3px] rounded-full bg-slate-200/80 overflow-hidden">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-[#4285F4] rounded-full will-change-transform"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
          ) : (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="text-xs sm:text-sm font-medium text-slate-500 tracking-wide whitespace-nowrap"
            >
              Trova, confronta e inizia il tuo corso
            </motion.p>
          )}
        </div>
      </div>

      {/* Quiet Skip Control */}
      <button
        type="button"
        onClick={finish}
        className="fixed bottom-6 right-6 px-3.5 py-2 text-xs font-medium text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
      >
        Salta
      </button>
    </motion.div>
  );
};
