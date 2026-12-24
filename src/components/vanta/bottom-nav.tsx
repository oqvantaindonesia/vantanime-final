"use client";

import type React from "react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { CalendarCheck, House, Search, User } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { useAuthStore } from "@/store/auth-store";
import { cn } from "@/lib/utils";
import { calm, tween } from "./motion";

type Point = [number, number];

/** Mobile menu. The star from the logo jumps between tabs and draws its ring around the icon. */
const BottomNav = () => {
  const pathname = usePathname();
  const { auth } = useAuthStore();
  const nav = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef(-1);
  const [schedule, setSchedule] = useState(false);

  useEffect(() => setSchedule(false), [pathname]);

  const active =
    pathname === ROUTES.HOME
      ? schedule ? 1 : 0
      : pathname.startsWith(ROUTES.SEARCH)
        ? 2
        : pathname.startsWith("/profile")
          ? 3
          : -1;

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g || !nav.current) return;
    let stop = false;

    const prep = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (c.width !== Math.floor(w * d)) {
        c.width = w * d;
        c.height = h * d;
      }
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      g.lineCap = "round";
    };
    const at = (i: number): Point => {
      const b = nav.current!.querySelectorAll("[data-tab] svg")[i].getBoundingClientRect();
      const r = c.getBoundingClientRect();
      return [b.left + b.width / 2 - r.left, b.top + b.height / 2 - r.top];
    };
    const onRing = (x: number, y: number, a: number): Point => {
      const ex = Math.cos(a) * 25;
      const ey = Math.sin(a) * 8.5;
      return [x + ex * 0.936 + ey * 0.352, y - ex * 0.352 + ey * 0.936];
    };
    const ring = (x: number, y: number, span: number) => {
      const N = 44;
      for (let k = 0; k < N; k++) {
        const a = -0.5 + (span * k) / N;
        const b = -0.5 + (span * (k + 1.3)) / N;
        const f = Math.sin((a + b) / 2) * 0.5 + 0.5;
        g.strokeStyle = `rgba(${155 + 62 * f},${115 + 92 * f},${242 + 8 * f},${0.2 + 0.8 * f})`;
        g.lineWidth = 0.5 + 2.3 * f * Math.sin(Math.PI * Math.min(1, 0.12 + k / N));
        g.beginPath();
        g.moveTo(...onRing(x, y, a));
        g.lineTo(...onRing(x, y, b));
        g.stroke();
      }
      return onRing(x, y, -0.5 + span);
    };
    const star = ([x, y]: Point, s: number, rot = 0) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const l = i % 2 ? s * 1.35 : s;
        g.lineTo(Math.cos(a) * l, Math.sin(a) * l);
        g.lineTo(Math.cos(a + 0.785) * s * 0.17, Math.sin(a + 0.785) * s * 0.17);
      }
      g.closePath();
      g.fillStyle = "#fff";
      g.fill();
      g.restore();
    };
    const rest = () => {
      prep();
      if (active >= 0) star(ring(...at(active), 6.05), 5);
    };

    const from = last.current;
    last.current = active;
    const run = async () => {
      if (active < 0 || from < 0 || from === active || calm()) return rest();
      const [x0, y0] = at(from);
      const [x1, y1] = at(active);
      const top = Math.min(y0, y1) - 34 - Math.abs(x1 - x0) * 0.06;
      const P = (k: number): Point => {
        const u = 1 - k;
        const a = x0 + 22;
        const b = x1 + 22;
        return [
          u * u * a + u * k * (a + b) + k * k * b,
          u * u * (y0 - 12) + 2 * u * k * top + k * k * (y1 - 12),
        ];
      };
      await tween(300, (k) => {
        if (stop) return;
        const e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
        prep();
        for (let n = 0; n < 18; n++) {
          g.strokeStyle = `rgba(155,115,242,${n / 18})`;
          g.lineWidth = 0.5 + (3.4 * n) / 18;
          g.beginPath();
          g.moveTo(...P(Math.max(0, e - 0.34 * (1 - n / 18))));
          g.lineTo(...P(Math.max(0, Math.min(e, e - 0.34 * (1 - (n + 1.2) / 18)))));
          g.stroke();
        }
        star(P(e), 6 + 3 * Math.sin(k * Math.PI), k * Math.PI);
      });
      await tween(360, (k) => {
        if (stop) return;
        const e = 1 - (1 - k) ** 3;
        prep();
        star(ring(x1, y1, 6.05 * e), 5 + 3 * (1 - e), (1 - e) * 2);
      });
    };
    void run();
    const ro = new ResizeObserver(rest);
    const t = setTimeout(() => ro.observe(c), 750);
    return () => {
      stop = true;
      clearTimeout(t);
      ro.disconnect();
    };
  }, [active]);

  const item = (i: number) =>
    cn(
      "flex flex-1 flex-col items-center justify-center gap-1 text-[11px] transition-colors [&_svg]:size-[21px]",
      active === i ? "font-semibold text-white" : "text-gray-400",
    );

  const goSchedule = (e: React.MouseEvent) => {
    if (pathname !== ROUTES.HOME) return;
    e.preventDefault();
    setSchedule(true);
    document.getElementById("jadwal")?.scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
  };
  const goHome = (e: React.MouseEvent) => {
    if (pathname !== ROUTES.HOME) return;
    e.preventDefault();
    setSchedule(false);
    window.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
  };
  const openLogin = () => {
    const button = [...document.querySelectorAll<HTMLElement>("[data-login]")].find(
      (el) => el.getClientRects().length > 0,
    );
    button?.click();
  };

  return (
    <nav
      ref={nav}
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-[90] flex h-[calc(4rem+env(safe-area-inset-bottom))] border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-x-0 -top-11 h-[calc(100%+2.75rem)] w-full" />
      <Link data-tab href={ROUTES.HOME} className={item(0)} onClick={goHome}>
        <House /> Beranda
      </Link>
      <Link data-tab href="/#jadwal" className={item(1)} onClick={goSchedule}>
        <CalendarCheck /> Jadwal
      </Link>
      <Link data-tab href={`${ROUTES.SEARCH}?q=""`} className={item(2)}>
        <Search /> Cari
      </Link>
      {auth ? (
        <Link data-tab href={`/profile/${auth.username}`} className={item(3)}>
          <User /> Profil
        </Link>
      ) : (
        <button data-tab type="button" className={item(3)} onClick={openLogin}>
          <User /> Profil
        </button>
      )}
    </nav>
  );
};

export default BottomNav;
