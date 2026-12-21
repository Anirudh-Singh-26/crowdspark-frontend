import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ScrollReveal } from "./ScrollReveal";

function MagneticLink({ to, className, children }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const canMagnet = () => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia?.("(pointer: fine)").matches &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    );
  };

  const onMouseMove = (e) => {
    if (!canMagnet()) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: dx * 0.14, y: dy * 0.18 });
  };

  const onMouseLeave = () => setOffset({ x: 0, y: 0 });

  return (
    <Link
      ref={ref}
      to={to}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{
        transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
        transition:
          offset.x === 0 && offset.y === 0
            ? "transform 350ms cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease, border-color 200ms ease"
            : "transform 80ms ease-out, background-color 200ms ease, border-color 200ms ease",
      }}
      className={className}
    >
      {children}
    </Link>
  );
}

export default function GalaxyConstellationCTA({ startCampaignPath = "/register" }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });
  const pulsesRef = useRef([]);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return undefined;

    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let stars = [];
    let rafId = 0;
    let inView = true;

    const initStars = () => {
      const count = width < 640 ? 28 : 54;
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.6 + 1.1,
      }));
    };

    const resize = () => {
      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initStars();
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const pointer = pointerRef.current;
      const maxDist = width < 640 ? 110 : 145;

      // Update positions
      if (!reducedMotion) {
        for (const s of stars) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.x < 0 || s.x > width) s.vx *= -1;
          if (s.y < 0 || s.y > height) s.vy *= -1;
        }
      }

      // Draw connecting constellation edges
      for (let i = 0; i < stars.length; i += 1) {
        const a = stars[i];
        for (let j = i + 1; j < stars.length; j += 1) {
          const b = stars[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.24;
            ctx.strokeStyle = `rgba(110, 231, 183, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        // Connect nearby stars toward pointer
        if (pointer.active) {
          const pdist = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (pdist < 175) {
            const alpha = (1 - pdist / 175) * 0.55;
            ctx.strokeStyle = `rgba(52, 211, 153, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // Draw star nodes
      for (const s of stars) {
        ctx.fillStyle = "rgba(167, 243, 208, 0.72)";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw click-triggered radial pulse rings
      const activePulses = [];
      for (const p of pulsesRef.current) {
        p.r += 2.6;
        p.alpha -= 0.015;
        if (p.alpha > 0) {
          ctx.strokeStyle = `rgba(52, 211, 153, ${p.alpha.toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.stroke();
          activePulses.push(p);
        }
      }
      pulsesRef.current = activePulses;

      if (!reducedMotion && inView) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!rafId && !reducedMotion && inView) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    resize();
    drawFrame();

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              inView = entries.some((entry) => entry.isIntersecting);
              if (inView) {
                startLoop();
              } else if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { threshold: 0.05 }
          )
        : null;

    if (observer) observer.observe(section);
    window.addEventListener("resize", resize, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  const handlePointerMove = (e) => {
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current = { x: -9999, y: -9999, active: false };
  };

  const handleClick = (e) => {
    if (e.target.closest("a, button")) return;
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    pulsesRef.current.push({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      r: 8,
      alpha: 0.75,
    });
  };

  return (
    <section
      ref={sectionRef}
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      onClick={handleClick}
      className="relative px-4 sm:px-8 lg:px-10 py-20 sm:py-24 bg-[#0b1912] text-white overflow-hidden cursor-crosshair"
    >
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.20),_transparent_58%)] pointer-events-none"
      />

      {/* Interactive Constellation Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      <div className="relative z-10 max-w-3xl mx-auto text-center cursor-default">
        <ScrollReveal variant="up">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300 mb-4">
            Fundora Network
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-white mb-5 leading-[1.16] tracking-tight text-balance">
            Ready to bring your project to life?
          </h2>
          <p className="text-base sm:text-lg text-green-100/80 mb-9 max-w-2xl mx-auto leading-relaxed">
            Whether you are raising funds for a community initiative or backing
            someone else&apos;s idea, start directly on Fundora.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <MagneticLink
              to={startCampaignPath}
              className="px-6 py-3 rounded-xl bg-green-600 hover:bg-green-500 text-white text-sm sm:text-base font-semibold shadow-lg shadow-green-950/40"
            >
              Launch Your Campaign
            </MagneticLink>
            <MagneticLink
              to="/explore"
              className="px-6 py-3 rounded-xl border border-green-300/35 bg-white/[0.06] hover:bg-white/[0.12] text-white text-sm sm:text-base font-semibold backdrop-blur-sm"
            >
              Explore Projects
            </MagneticLink>
            <MagneticLink
              to="/creators"
              className="px-5 py-3 rounded-xl text-emerald-300 hover:text-white text-sm font-semibold"
            >
              Meet Creators →
            </MagneticLink>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

