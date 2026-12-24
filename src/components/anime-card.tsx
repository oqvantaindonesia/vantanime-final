import React from "react";
import Link from "next/link";
import Image from "next/image";

import { cn, formatSecondsToMMSS } from "@/lib/utils";
import { WatchHistory } from "@/hooks/use-get-bookmark";
import { Progress } from "./ui/progress";

type Props = {
  className?: string;
  poster: string;
  title: string;
  episodeCard?: boolean;
  episodes?: number | null;
  score?: number | null;
  format?: string | null;
  subTitle?: string;
  displayDetails?: boolean;
  variant?: "sm" | "lg";
  href?: string;
  showGenre?: boolean;
  watchDetail?: WatchHistory | null;
  rank?: number;
};

const AnimeCard = ({
  displayDetails = true,
  variant = "sm",
  ...props
}: Props) => {
  const safeCurrent =
    typeof props.watchDetail?.current === "number"
      ? props.watchDetail.current
      : 0;
  const safeTotal =
    typeof props.watchDetail?.timestamp === "number" &&
    props.watchDetail.timestamp > 0
      ? props.watchDetail.timestamp
      : 0;

  const clampedCurrent = Math.min(safeCurrent, safeTotal);
  const percentage = safeTotal > 0 ? (clampedCurrent / safeTotal) * 100 : 0;

  const picture = (
    <span
      className={cn([
        "relative block aspect-[0.72] w-full overflow-hidden rounded-xl bg-card transition-[transform,border-radius] duration-300",
        "group-hover:-translate-y-1 group-active:scale-95 group-active:-skew-x-3 group-active:rounded-[1.4rem_0.75rem]",
        !displayDetails && "h-full",
      ])}
    >
      <Image
        src={props.poster}
        alt={displayDetails ? "" : props.title}
        height={100}
        width={100}
        className="h-full w-full object-cover"
        unoptimized
      />
      {displayDetails && !!props.rank && <b className="v-rank">{props.rank}</b>}
      {displayDetails && props.episodeCard && !!props.episodes && (
        <span className="v-tag absolute bottom-2 left-1.5">Ep {props.episodes}</span>
      )}
      {displayDetails && props.watchDetail && (
        <Progress value={percentage} className="absolute inset-x-0 bottom-0 h-1 rounded-none" />
      )}
    </span>
  );

  if (!displayDetails) {
    return (
      <Link
        href={props.href as string}
        className={cn([
          "group block shrink-0",
          variant === "sm" && "w-[8rem] md:w-[12rem]",
          variant === "lg" && "w-[9rem] md:w-[16rem]",
          props.className,
        ])}
      >
        {picture}
      </Link>
    );
  }

  return (
    <Link href={props.href as string} className={cn(["group block w-full min-w-0", props.className])}>
      {picture}
      <span className="mt-2 line-clamp-2 text-[13px] font-medium leading-tight text-white md:text-[15px]">
        {props.title}
      </span>
      <span className="mt-1 block text-xs text-gray-400">
        {props.watchDetail
          ? `Ep ${props.watchDetail.episodeNumber} • ${formatSecondsToMMSS(props.watchDetail.current)} / ${formatSecondsToMMSS(props.watchDetail.timestamp)}`
          : props.subTitle || (
              <>
                {props.format?.replace(/_/g, " ")}
                {!!props.score && (
                  <b className="ml-2 font-medium text-[#f2b45c]">★ {(props.score / 10).toFixed(1)}</b>
                )}
              </>
            )}
      </span>
    </Link>
  );
};

export default AnimeCard;
