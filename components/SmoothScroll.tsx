"use client";

import { useEffect } from "react";
import Lenis from "lenis";

export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    let id = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      id = requestAnimationFrame(raf);
    };
    id = requestAnimationFrame(raf);

    // anchor links scroll smoothly through Lenis
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a[href^='#']") as HTMLAnchorElement | null;
      if (!a) return;
      const hash = a.getAttribute("href");
      if (!hash || hash === "#") return;
      const el = document.querySelector(hash);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el as HTMLElement, { offset: 0 });
    };
    document.addEventListener("click", onClick);

    // the intro preloader locks scrolling while it plays
    const lock = () => lenis.stop();
    const unlock = () => lenis.start();
    window.addEventListener("intro:lock", lock);
    window.addEventListener("intro:unlock", unlock);

    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("click", onClick);
      window.removeEventListener("intro:lock", lock);
      window.removeEventListener("intro:unlock", unlock);
      lenis.destroy();
    };
  }, []);
  return null;
}
