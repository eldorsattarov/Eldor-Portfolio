"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useIntroFinish } from "./IntroProvider";

const NAME = "ELDOR";
const FINAL = "PORTFOLIO";
const SEEN_KEY = "intro-seen";
const ease = [0.77, 0, 0.18, 1] as const;

type Phase = "dot" | "bang" | "name" | "morph" | "exit";

/** Builds the in-between words of the morph: ELDOR → PLDOR → PODOR … → PORTFOLIO. */
const morphFrames = (from: string, to: string) =>
  Array.from({ length: to.length }, (_, i) => to.slice(0, i + 1) + from.slice(i + 1));

/**
 * Preloader inspired by the reference reel: a dot lights up, grows into "!",
 * tips over into the name letter by letter, then the letters flip into PORTFOLIO
 * and the curtain lifts. Plays once per browser session.
 */
export function Intro() {
  const finish = useIntroFinish();
  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState<Phase>("dot");
  const [word, setWord] = useState(NAME);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
    } catch {}
    if (reduce || seen) {
      setVisible(false);
      finish();
      return;
    }

    window.dispatchEvent(new Event("intro:lock"));
    document.documentElement.style.overflow = "hidden";

    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    at(650, () => setPhase("bang"));
    at(1150, () => setPhase("name"));
    at(2150, () => setPhase("morph"));
    morphFrames(NAME, FINAL).forEach((w, i) => at(2250 + i * 95, () => setWord(w)));
    at(3500, () => setPhase("exit"));
    at(4300, () => close());

    return () => timers.current.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    timers.current.forEach(clearTimeout);
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {}
    document.documentElement.style.overflow = "";
    window.dispatchEvent(new Event("intro:unlock"));
    setVisible(false);
    finish();
  };

  const showBang = phase === "dot" || phase === "bang";
  const showWord = phase === "name" || phase === "morph" || phase === "exit";

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="intro"
          aria-hidden
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#050608]"
          animate={phase === "exit" ? { y: "-100%" } : { y: 0 }}
          transition={{ duration: 0.8, ease }}
          exit={{ opacity: 0 }}
        >
          {/* spotlight */}
          <motion.div
            className="pointer-events-none absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: "radial-gradient(circle, rgb(255 255 255 / .13) 0%, transparent 65%)" }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: showWord ? 0.55 : 1, scale: showWord ? 1.6 : 1 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
          />

          <div className="relative flex h-[1.1em] items-end font-display text-[clamp(64px,13vw,190px)] font-bold leading-none tracking-[-0.05em]">
            {/* "!" built from a dot and a bar, tips over when the name arrives */}
            <AnimatePresence>
              {showBang && (
                <motion.span
                  key="bang"
                  className="absolute bottom-[0.06em] left-1/2 flex -translate-x-1/2 flex-col items-center gap-[0.07em]"
                  style={{ transformOrigin: "50% 100%" }}
                  exit={{ rotate: 90, opacity: 0, transition: { duration: 0.45, ease } }}
                >
                  <motion.span
                    className="block w-[0.12em] rounded-full bg-white"
                    style={{ height: "0.55em", transformOrigin: "50% 100%" }}
                    initial={{ scaleY: 0, opacity: 0 }}
                    animate={phase === "bang" ? { scaleY: 1, opacity: 1 } : { scaleY: 0, opacity: 0 }}
                    transition={{ duration: 0.45, ease }}
                  />
                  <motion.span
                    className="block h-[0.13em] w-[0.13em] rounded-full bg-white shadow-[0_0_30px_rgba(255,255,255,0.7)]"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.15 }}
                  />
                </motion.span>
              )}
            </AnimatePresence>

            {showWord && (
              <span className="flex" style={{ perspective: 800 }}>
                {word.split("").map((ch, i) => {
                  const entering = phase === "name";
                  return (
                    <motion.span
                      key={`${i}-${ch}`}
                      className="text-silver inline-block"
                      style={{ transformOrigin: entering ? "0% 100%" : "50% 50%" }}
                      initial={entering ? { rotate: 90, opacity: 0, y: "-0.2em" } : { rotateX: 90, opacity: 0 }}
                      animate={{ rotate: 0, rotateX: 0, opacity: 1, y: 0 }}
                      transition={
                        entering
                          ? { delay: i * 0.09, type: "spring", stiffness: 260, damping: 16 }
                          : { duration: 0.35, ease: "easeOut" }
                      }
                    >
                      {ch}
                    </motion.span>
                  );
                })}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={close}
            className="absolute right-6 bottom-6 cursor-pointer rounded-full border border-white/15 px-4 py-2 font-mono text-[11px] tracking-[0.12em] text-white/50 transition hover:border-white/40 hover:text-white"
          >
            SKIP →
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
