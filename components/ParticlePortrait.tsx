"use client";

import { useEffect, useRef } from "react";

type Particle = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; dx: number; dy: number };
type Dust = { x: number; y: number; r: number; phase: number; speed: number };

type Props = {
  /** the hero box the canvas covers */
  heroRef: React.RefObject<HTMLDivElement | null>;
  /** the absolutely-positioned box the real photo sits in; particles assemble into it */
  photoRef: React.RefObject<HTMLDivElement | null>;
  src: string;
  /** image aspect (height / width) */
  aspect: number;
  /** start assembling (after the intro) */
  start: boolean;
};

const LEVELS = 6;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Dust scattered across the hero gathers into a particle portrait sampled from the
 * cut-out photo, then hands over to the real photo. Hovering the portrait dissolves
 * it back into particles; scrolling blows them away.
 */
export function ParticlePortrait({ heroRef, photoRef, src, aspect, start }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startRef = useRef(start);
  startRef.current = start;

  useEffect(() => {
    const hero = heroRef.current;
    const photo = photoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!hero || !photo || !canvas || !ctx) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      photo.style.opacity = "1";
      return;
    }

    let W = 0;
    let H = 0;
    let groups: Particle[][] = [];
    let dust: Dust[] = [];
    let box = { x: 0, y: 0, w: 0, h: 0 };
    let raf = 0;
    let t0 = 0;
    let visible = true;
    let hover = 0;
    const mouse = { x: -9999, y: -9999, inside: false };
    const img = new Image();
    img.src = src;

    const colors = Array.from({ length: LEVELS }, (_, i) => {
      const c = Math.round(110 + (i / (LEVELS - 1)) * 145);
      return `rgb(${c},${c},${Math.min(255, c + 8)})`;
    });

    const build = () => {
      W = hero.clientWidth;
      H = hero.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const pw = photo.offsetWidth;
      const ph = pw * aspect;
      box = { x: photo.offsetLeft, y: photo.offsetTop + photo.offsetHeight - ph, w: pw, h: ph };

      const step = W < 700 ? 5 : 4;
      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.round(pw));
      off.height = Math.max(1, Math.round(ph));
      const o = off.getContext("2d", { willReadFrequently: true });
      if (!o) return;
      o.drawImage(img, 0, 0, off.width, off.height);
      const data = o.getImageData(0, 0, off.width, off.height).data;

      const old = groups.flat();
      groups = Array.from({ length: LEVELS }, () => []);
      let k = 0;
      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          const i = (y * off.width + x) * 4;
          if ((data[i + 3] ?? 0) < 140) continue;
          const lum = 0.3 * (data[i] ?? 0) + 0.59 * (data[i + 1] ?? 0) + 0.11 * (data[i + 2] ?? 0);
          const level = Math.min(LEVELS - 1, Math.floor((lum / 256) * LEVELS * 1.15));
          const prev = old[k++];
          const ang = Math.random() * Math.PI * 2;
          groups[level]?.push({
            x: prev?.x ?? Math.random() * W,
            y: prev?.y ?? Math.random() * H,
            vx: 0,
            vy: 0,
            tx: box.x + x,
            ty: box.y + y,
            dx: Math.cos(ang) * (0.4 + Math.random()),
            dy: Math.sin(ang) * (0.4 + Math.random()) - 0.6,
          });
        }
      }

      dust = Array.from({ length: Math.round((W * H) / 3500) }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() < 0.85 ? 0.8 : 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.6,
      }));
    };

    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      if (!startRef.current) {
        t0 = 0;
        ctx.clearRect(0, 0, W, H);
        return;
      }
      if (!t0) t0 = t;
      const el = (t - t0) / 1000;

      const heroH = hero.offsetHeight || 1;
      const scroll = clamp01(window.scrollY / (heroH * 0.7));
      const pull = clamp01((el - 0.15) / 1.4); // how strongly particles seek their spot
      const handover = clamp01((el - 2.1) / 0.9); // real photo fades in
      hover += ((mouse.inside ? 1 : 0) - hover) * 0.08;

      photo.style.opacity = String(handover * (1 - hover * 0.9) * (1 - scroll * 1.4));
      const pAlpha = Math.max(1 - handover, hover * 0.95, Math.min(1, scroll * 1.6));

      ctx.clearRect(0, 0, W, H);

      // twinkling dust across the hero
      ctx.fillStyle = "#ffffff";
      for (const d of dust) {
        ctx.globalAlpha = (0.12 + 0.25 * (0.5 + 0.5 * Math.sin(el * d.speed + d.phase))) * (1 - handover * 0.5);
        ctx.fillRect(d.x, d.y - scroll * 60 * d.speed, d.r, d.r);
      }

      if (pAlpha < 0.02 && hover < 0.02) {
        // still keep particles parked on target so a hover starts from the portrait
        for (const g of groups) for (const p of g) {
          p.x = p.tx;
          p.y = p.ty;
          p.vx = p.vy = 0;
        }
        ctx.globalAlpha = 1;
        return;
      }

      const R = 70;
      const R2 = R * R;
      const blow = scroll * 320;
      const k = 0.012 + pull * 0.05;
      for (let L = 0; L < groups.length; L++) {
        const g = groups[L];
        if (!g) continue;
        ctx.fillStyle = colors[L] ?? "#fff";
        ctx.globalAlpha = pAlpha;
        ctx.beginPath();
        for (const p of g) {
          const tx = p.tx + p.dx * blow;
          const ty = p.ty + p.dy * blow;
          let ax = (tx - p.x) * k;
          let ay = (ty - p.y) * k;
          const mx = p.x - mouse.x;
          const my = p.y - mouse.y;
          const d2 = mx * mx + my * my;
          if (d2 < R2) {
            const f = (1 - d2 / R2) * 5;
            const d = Math.sqrt(d2) || 1;
            ax += (mx / d) * f;
            ay += (my / d) * f;
          }
          p.vx = (p.vx + ax) * 0.84;
          p.vy = (p.vy + ay) * 0.84;
          p.x += p.vx;
          p.y += p.vy;
          ctx.rect(p.x, p.y, 1.6, 1.6);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const toLocal = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = toLocal(e);
      mouse.x = p.x;
      mouse.y = p.y;
      mouse.inside = p.x > box.x + box.w * 0.12 && p.x < box.x + box.w * 0.88 && p.y > box.y && p.y < box.y + box.h * 0.75;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -9999;
      mouse.inside = false;
    };

    let resizeTimer = 0;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(build, 150);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });

    img.onload = () => {
      build();
      raf = requestAnimationFrame(tick);
      io.observe(hero);
      hero.addEventListener("pointermove", onMove);
      hero.addEventListener("pointerleave", onLeave);
      window.addEventListener("resize", onResize);
    };
    img.onerror = () => {
      photo.style.opacity = "1";
    };

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      io.disconnect();
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
    };
  }, [heroRef, photoRef, src, aspect]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 z-[2]" />;
}
