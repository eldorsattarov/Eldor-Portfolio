"use client";

import { createContext, useContext, useState } from "react";

type IntroCtx = { done: boolean; finish: () => void };
const IntroContext = createContext<IntroCtx>({ done: true, finish: () => {} });

export function IntroProvider({ children }: { children: React.ReactNode }) {
  const [done, setDone] = useState(false);
  return <IntroContext.Provider value={{ done, finish: () => setDone(true) }}>{children}</IntroContext.Provider>;
}

/** true once the intro preloader has finished (or was skipped). */
export const useIntroDone = () => useContext(IntroContext).done;
export const useIntroFinish = () => useContext(IntroContext).finish;
