"use client";

import { useEffect, useRef, useState } from "react";
import { calm } from "./motion";

const SPLASH_KEY = "vantanime-splash";

/** The logo draws itself, then one slash along the V splits the screen. */
const Splash = () => {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el || calm() || document.documentElement.classList.contains("no-splash")) {
      setGone(true);
      return;
    }
    let parts: HTMLElement[] = [];
    const timer = setTimeout(async () => {
      try {
        sessionStorage.setItem(SPLASH_KEY, "1");
      } catch {}
      const W = innerWidth;
      const H = innerHeight;
      const off = Math.min(W * 0.16, H * 0.28);
      const mid = W / 2;
      const half = (clip: string) => {
        const c = el.cloneNode(true) as HTMLElement;
        c.classList.add("still");
        c.style.clipPath = clip;
        document.body.append(c);
        return c;
      };
      const line = document.createElement("div");
      const len = Math.hypot(off * 2, H) * 1.3;
      const angle = Math.atan2(-H, off * 2);
      line.className = "v-cut";
      line.style.cssText = `left:${mid - len / 2}px;top:${H / 2 - 1}px;width:${len}px`;
      document.body.append(line);
      parts = [line];
      await line.animate(
        [
          { transform: `rotate(${angle}rad) scaleX(0)` },
          { transform: `rotate(${angle}rad) scaleX(1)` },
        ],
        { duration: 130, easing: "cubic-bezier(.7,0,.84,0)", fill: "forwards" },
      ).finished;
      const a = half(`polygon(0 0,${mid + off}px 0,${mid - off}px 100%,0 100%)`);
      const b = half(`polygon(${mid + off}px 0,100% 0,100% 100%,${mid - off}px 100%)`);
      parts.push(a, b);
      setGone(true);
      line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
      const opt = { duration: 540, easing: "cubic-bezier(.5,0,.75,.4)", fill: "forwards" } as const;
      await Promise.all([
        a.animate([{ transform: "none" }, { transform: "translateX(-75vw)" }], opt).finished,
        b.animate([{ transform: "none" }, { transform: "translateX(75vw)" }], opt).finished,
      ]);
      parts.forEach((p) => p.remove());
    }, 1750);
    return () => {
      clearTimeout(timer);
      parts.forEach((p) => p.remove());
    };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="v-splash" aria-hidden suppressHydrationWarning>
      <svg className="v-silk" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="v-s1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8d83b5" stopOpacity="0" />
            <stop offset=".45" stopColor="#8d83b5" stopOpacity=".5" />
            <stop offset="1" stopColor="#8d83b5" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="v-s2" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9b73f2" stopOpacity=".34" />
            <stop offset="1" stopColor="#9b73f2" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M270-10C240 120 190 170 60 235 10 262-10 300-10 330V215C60 190 150 150 190 60 200 30 205 10 206-10Z" fill="url(#v-s1)" />
        <path className="ln" pathLength={1} d="M270-10C240 120 190 170 60 235 10 262-10 300-10 330" />
        <path d="M-10 610C60 640 130 660 215 680 310 704 370 760 410 850V690C350 650 270 655 190 640 110 625 40 590-10 560Z" fill="url(#v-s2)" />
        <path className="ln" pathLength={1} d="M-10 610C60 640 130 660 215 680 310 704 370 760 410 850" />
      </svg>
      <svg className="v-mark" viewBox="0 0 1050 720">
        <defs>
          <mask id="v-ring" maskUnits="userSpaceOnUse" x="0" y="0" width="1050" height="720">
            <path className="r1" pathLength={1} d="M225 385C95 465 25 530 35 578 45 632 200 630 360 592 575 545 770 465 905 368" />
            <path className="r2" pathLength={1} d="M790 478C920 425 1020 340 1018 290 1015 255 980 253 938 257" />
          </mask>
          <mask id="v-body" maskUnits="userSpaceOnUse" x="0" y="0" width="1050" height="720">
            <rect className="vb" x="-300" y="-20" width="1900" height="760" fill="#fff" />
          </mask>
        </defs>
        <image href="/vanta/mark.webp" width="1050" height="720" mask="url(#v-ring)" />
        <image href="/vanta/mark.webp" width="1050" height="720" mask="url(#v-body)" />
        <g transform="translate(906 333)">
          <path className="st" fill="#fff" d="M0-138C5-30 8-12 70 0 8 10 5 26 0 136-5 26-8 10-70 0-8-12-5-30 0-138Z" />
        </g>
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="v-word" src="/vanta/word.webp" alt="" />
      <span className="v-kana">バンタニメ</span>
      <span className="v-bar">
        <i />
      </span>
    </div>
  );
};

export default Splash;
