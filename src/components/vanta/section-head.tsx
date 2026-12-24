import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

type Props = {
  title: string;
  onPrev?: () => void;
  onNext?: () => void;
  canPrev?: boolean;
  canNext?: boolean;
};

const button =
  "grid size-10 place-items-center rounded-full bg-secondary text-white transition active:scale-90 hover:bg-slate-700 disabled:opacity-35 [&_svg]:size-[18px]";

const SectionHead = ({ title, onPrev, onNext, canPrev = true, canNext = true }: Props) => (
  <div className="flex w-full items-center justify-between gap-4">
    <h2 className="v-title text-xl text-white md:text-3xl">{title}</h2>
    {(onPrev || onNext) && (
      <div className="flex gap-2">
        <button type="button" aria-label="Sebelumnya" className={button} onClick={onPrev} disabled={!canPrev}>
          <ArrowLeft />
        </button>
        <button type="button" aria-label="Berikutnya" className={button} onClick={onNext} disabled={!canNext}>
          <ArrowRight />
        </button>
      </div>
    )}
  </div>
);

export default SectionHead;
