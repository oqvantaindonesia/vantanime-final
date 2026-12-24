"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { calm } from "./motion";

/** Card row. On phones it scrolls sideways and the cards lean into a fast swipe. */
const Rail = ({ children, className }: { children: React.ReactNode; className?: string }) => {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let last = 0;
    let speed = 0;
    let raf = 0;
    const step = () => {
      const x = el.scrollLeft;
      speed += ((x - last) * 0.55 - speed) * 0.22;
      last = x;
      if (Math.abs(speed) < 0.06) {
        raf = 0;
        el.style.setProperty("--lean", "0deg");
        return;
      }
      el.style.setProperty("--lean", `${Math.max(-9, Math.min(9, -speed)).toFixed(2)}deg`);
      raf = requestAnimationFrame(step);
    };
    const onScroll = () => {
      if (raf || calm()) return;
      last = el.scrollLeft;
      raf = requestAnimationFrame(step);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={box} className={cn("v-grid v-rail", className)}>
      {children}
    </div>
  );
};

export default Rail;
