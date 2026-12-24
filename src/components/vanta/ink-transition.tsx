"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { calm, tween } from "./motion";

type Dot = [number, number, number];

/** Screentone ink that spreads from the tap, covers the page, then drains into the next one. */
const InkTransition = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const uncover = useRef<(() => void) | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    uncover.current?.();
  }, [pathname]);

  useEffect(() => {
    const onClick = async (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.("a");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      const c = canvas.current;
      const g = c?.getContext("2d");
      if (!c || !g || calm() || uncover.current) return;
      e.preventDefault();

      const W = innerWidth;
      const H = innerHeight;
      const x = e.clientX || W / 2;
      const y = e.clientY || H / 2;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      const S = Math.max(26, Math.min(58, W / 15));
      const far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
      c.width = W * dpr;
      c.height = H * dpr;
      c.style.display = "block";
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      const dots: Dot[] = [];
      const n = Math.ceil(Math.hypot(W, H) / S / 2) + 1;
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) {
          const u = (i + (j & 1) * 0.5) * S;
          const v = j * S * 0.87;
          const px = W / 2 + u * 0.966 - v * 0.259;
          const py = H / 2 + u * 0.259 + v * 0.966;
          if (px > -S && px < W + S && py > -S && py < H + S)
            dots.push([px, py, Math.hypot(px - x, py - y) / far]);
        }

      const paint = (k: number, close: boolean) => {
        g.clearRect(0, 0, W, H);
        for (const [color, lag] of [["#9b73f2", 0], ["#1b1233", 0.09]] as const) {
          g.fillStyle = color;
          g.beginPath();
          for (const [px, py, d] of dots) {
            const l = close ? 0.09 - lag : lag;
            let r = Math.max(0, Math.min(1, (k * 1.75 - d - l) / 0.6));
            if (close) r = 1 - r;
            if (r <= 0) continue;
            r = S * 0.67 * r * (2 - r);
            g.moveTo(px + r, py);
            g.arc(px, py, r, 0, 6.2832);
          }
          g.fill();
        }
      };

      let covered = false;
      let arrived = false;
      let done = false;
      const reveal = async () => {
        if (done || !covered || !arrived) return;
        done = true;
        await tween(420, (k) => paint(k, true));
        c.style.display = "none";
        uncover.current = null;
      };
      uncover.current = () => {
        arrived = true;
        void reveal();
      };
      await tween(320, (k) => paint(k, false));
      covered = true;
      router.push(url.pathname + url.search + url.hash);
      void reveal();
      // Never leave the page covered if navigation stalls.
      setTimeout(() => uncover.current?.(), 5000);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[200] hidden h-full w-full"
    />
  );
};

export default InkTransition;
