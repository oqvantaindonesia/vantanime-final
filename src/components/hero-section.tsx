"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import Container from "./container";
import { ROUTES } from "@/constants/routes";
import { MediaList } from "@/types/miruro-api";
import { cn } from "@/lib/utils";
import { Tone, loadImg } from "./vanta/tone";
import { calm, sameOrigin } from "./vanta/motion";

type IHeroSectionProps = {
  spotlightAnime: MediaList[];
  isDataLoading: boolean;
};

const STATUS: Record<string, string> = {
  RELEASING: "Ongoing",
  FINISHED: "Tamat",
  NOT_YET_RELEASED: "Segera",
  HIATUS: "Hiatus",
  CANCELLED: "Dibatalkan",
};

const pick = (anime: MediaList) => {
  const cover = anime.coverImage?.extraLarge || anime.coverImage?.large || "";
  return matchMedia("(min-width:768px)").matches ? anime.bannerImage || cover : cover;
};

const HeroSection = ({ spotlightAnime, isDataLoading }: IHeroSectionProps) => {
  const list = spotlightAnime;
  const [index, setIndex] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const tone = useRef<Tone | null>(null);
  const images = useRef(new Map<number, Promise<HTMLImageElement | null>>());
  const busy = useRef(false);
  const current = useRef(0);
  const ready = !isDataLoading && !!list?.length;

  const image = useCallback(
    (i: number) => {
      const anime = list[(i + list.length) % list.length];
      let p = images.current.get(anime.id);
      if (!p) {
        p = loadImg(sameOrigin(pick(anime))).catch(() => null) as Promise<HTMLImageElement | null>;
        images.current.set(anime.id, p);
      }
      return p;
    },
    [list],
  );

  const go = useCallback(
    async (step: number, dragged = false) => {
      if (busy.current || list.length < 2) return;
      busy.current = true;
      const next = (current.current + step + list.length) % list.length;
      const img = await image(next);
      current.current = next;
      setIndex(next);
      if (art.current) art.current.style.backgroundImage = `url("${pick(list[next])}")`;
      const t = tone.current;
      if (t?.ok && img) {
        if (!dragged) {
          t.setB(img);
          t.p.mixAB = 0;
          t.p.O = [step > 0 ? 1 : 0, 0.4];
        }
        await t.to("mixAB", 1, dragged ? 420 : 900);
        t.swap();
      }
      void image(next + step);
      busy.current = false;
    },
    [image, list],
  );

  useEffect(() => {
    const el = art.current;
    if (!ready || !el) return;
    const shots = images.current;
    shots.clear();
    current.current = 0;
    setIndex(0);
    el.style.backgroundImage = `url("${pick(list[0])}")`;
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 h-full w-full";
    let dead = false;
    if (!calm())
      void image(0).then((img) => {
        if (dead || !img) return;
        el.append(canvas);
        const t = new Tone(canvas, { cell: 7, focus: 0.82 });
        if (!t.ok) return canvas.remove();
        tone.current = t;
        t.setA(img);
        void t.to("ink", 1, 1600, (k: number) => k);
        void image(1);
      });
    return () => {
      dead = true;
      tone.current?.kill();
      tone.current = null;
      canvas.remove();
    };
  }, [ready, list, image]);

  useEffect(() => {
    if (!ready) return;
    const timer = setInterval(() => {
      if (!document.hidden && window.scrollY < 200 && !calm()) void go(1);
    }, 7000);
    return () => clearInterval(timer);
  }, [ready, go, index]);

  // The next slide bleeds in under the finger.
  const drag = useRef<{ x: number; y: number; d: number; dir: number; live: boolean } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if (busy.current || (e.target as Element).closest("button")) return;
    drag.current = { x: e.clientX, y: e.clientY, d: 0, dir: 0, live: false };
  };
  const onMove = async (e: React.PointerEvent) => {
    const s = drag.current;
    if (!s) return;
    s.d = e.clientX - s.x;
    if (!s.live) {
      if (Math.abs(s.d) < 10) return;
      if (Math.abs(e.clientY - s.y) > Math.abs(s.d)) {
        drag.current = null;
        return;
      }
      s.live = true;
      box.current?.setPointerCapture(e.pointerId);
    }
    const t = tone.current;
    if (!t?.ok || list.length < 2) return;
    const dir = s.d < 0 ? 1 : -1;
    if (dir !== s.dir) {
      s.dir = dir;
      const img = await image(current.current + dir);
      if (!img || s.dir !== dir || drag.current !== s) return;
      t.setB(img);
      t.p.O = [dir > 0 ? 1 : 0, 0.5];
    }
    t.p.mixAB = Math.min(0.8, Math.abs(s.d) / window.innerWidth);
    t.touch();
  };
  const onUp = (e: React.PointerEvent) => {
    const s = drag.current;
    drag.current = null;
    if (!s?.live) return;
    box.current?.addEventListener(
      "click",
      (c) => {
        c.preventDefault();
        c.stopPropagation();
      },
      { capture: true, once: true },
    );
    if (e.type === "pointerup" && Math.abs(s.d) > 54) void go(s.d < 0 ? 1 : -1, !!tone.current?.ok);
    else if (tone.current?.ok) void tone.current.to("mixAB", 0, 260);
  };

  if (!ready) return <div className="v-hero v-bone" />;

  const anime = list[index] || list[0];
  const title = anime.title?.english || anime.title?.romaji || anime.title?.native || "Untitled";
  const href = `${ROUTES.ANIME_DETAILS}/${anime.id}`;

  return (
    <div
      ref={box}
      className="v-hero relative w-full touch-pan-y select-none overflow-hidden"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div ref={art} className="absolute inset-0 bg-card bg-cover bg-[50%_20%]" />
      <div className="v-shade pointer-events-none absolute inset-0" />
      <Container className="relative z-10 flex h-full items-end justify-between gap-5 pb-14 md:pb-20">
        <Link key={anime.id} href={href} draggable={false} className="min-w-0 md:max-w-[46rem]">
          <span className="v-tag v-deal">{STATUS[anime.status] || anime.format}</span>
          <h1 className="v-title v-deal mt-2 line-clamp-3 text-[clamp(1.7rem,6vw,4.4rem)] leading-[1.02] text-white [animation-delay:60ms]">
            {title}
          </h1>
          <p className="v-deal mt-2 text-sm text-gray-300 [animation-delay:120ms] md:text-base">
            {!!anime.averageScore && (
              <b className="mr-3 font-semibold text-[#f2b45c]">★ {(anime.averageScore / 10).toFixed(1)}</b>
            )}
            {[anime.seasonYear, ...(anime.genres?.slice(0, 2) || [])].filter(Boolean).join(" • ")}
          </p>
        </Link>
        <Link
          href={href}
          aria-label={`Buka ${title}`}
          className="grid size-[3.7rem] shrink-0 place-items-center rounded-[1.25rem] bg-primary text-primary-foreground transition active:scale-90 md:size-20 md:rounded-[1.7rem]"
        >
          <Play className="size-6 fill-current md:size-8" />
        </Link>
      </Container>
      <div className="absolute inset-x-0 bottom-7 z-10 md:bottom-11">
        <Container className="flex">
          {list.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Slide ${i + 1}`}
              aria-current={i === index}
              className="group py-2 pr-1.5"
              onClick={() => i !== index && go(i - index)}
            >
              <span
                className={cn(
                  "block h-[3px] -skew-x-[28deg] transition-all duration-300",
                  i === index ? "w-7 bg-primary" : "w-2 bg-slate-600",
                )}
              />
            </button>
          ))}
        </Container>
      </div>
    </div>
  );
};

export default HeroSection;
