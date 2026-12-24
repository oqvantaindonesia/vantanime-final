"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Tone, loadImg } from "./tone";
import { calm, sameOrigin } from "./motion";

type Props = { mobile: string; desktop?: string | null; className?: string };

/** An image that prints in as manga screentone before it ripens into colour. */
const ToneImage = ({ mobile, desktop, className }: Props) => {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const src = (matchMedia("(min-width:768px)").matches && desktop) || mobile;
    el.style.backgroundImage = `url("${src}")`;
    if (!src || calm()) return;
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 h-full w-full";
    let tone: Tone | null = null;
    let dead = false;
    loadImg(sameOrigin(src))
      .then((img) => {
        if (dead) return;
        el.append(canvas);
        tone = new Tone(canvas, { cell: 7, focus: 0.8 });
        if (!tone.ok) return canvas.remove();
        tone.setA(img);
        void tone.to("ink", 1, 1500, (t: number) => t);
      })
      .catch(() => canvas.remove());
    return () => {
      dead = true;
      tone?.kill();
      canvas.remove();
    };
  }, [mobile, desktop]);

  return <div ref={box} className={cn("absolute inset-0 bg-card bg-cover bg-[50%_20%]", className)} />;
};

export default ToneImage;
