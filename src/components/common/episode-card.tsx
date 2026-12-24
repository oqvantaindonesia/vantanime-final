"use client";

import React from "react";

import { cn } from "@/lib/utils";

import { ROUTES } from "@/constants/routes";
import { Episode } from "@/types/episodes";
import { useAnimeStore } from "@/store/anime-store";
import { useHasAnimeWatched } from "@/hooks/use-is-anime-watched";
import { Captions, Check, Mic, Play } from "lucide-react";
import Link from "next/link";
import { WatchHistory } from "@/hooks/use-get-bookmark";

import { useSearchParams } from "next/navigation";

type Props = {
  className?: string;
  episode: Episode;
  showCard?: boolean;
  animeId: string;
  variant?: "card" | "list";
  subOrDub?: { sub: number; dub: number };
  watchedEpisodes?: WatchHistory[] | null;
};

const EpisodeCard = ({
  showCard = false,
  variant = "card",
  ...props
}: Props) => {
  const searchParams = useSearchParams();
  const epParam = searchParams.get("ep");
  const activeEpNum = epParam ? Number(epParam) : null;

  const { selectedEpisode } = useAnimeStore();
  const { hasWatchedEpisode } = useHasAnimeWatched(
    props.animeId,
    props.episode.episodeId,
    props.watchedEpisodes!,
    props.episode.number,
  );

  const isSelected =
    activeEpNum !== null
      ? activeEpNum === props.episode.number
      : selectedEpisode === props.episode.episodeId ||
        (!!selectedEpisode && selectedEpisode.endsWith(`/${props.episode.number}`));

  if (showCard && variant === "card") {
    return (
      <div
        className={cn([
          "rounded-xl overflow-hidden relative cursor-pointer ",
          "h-[8.625rem] min-w-[8.625rem] max-w-[10.625rem] md:h-[10.75rem] md:max-w-[12.5rem]",
          props.className,
        ])}
      >
        <div className="absolute inset-0 m-auto h-full w-full bg-gradient-to-t from-[#000000a9] to-transparent"></div>
        <div className="absolute bottom-0 flex flex-col gap-1 px-4 pb-3">
          <h5 className="line-clamp-1">{`${props.episode.number}. ${props.episode.title}`}</h5>
        </div>
      </div>
    );
  } else if (!showCard && variant === "card") {
    return (
      <Link
        href={`${ROUTES.WATCH}?anime=${props.animeId}&ep=${props.episode.number}`}
      >
        <div
          className={cn([
            "group flex items-center gap-3 overflow-hidden rounded-2xl bg-card pr-2 transition-colors hover:bg-secondary",
            isSelected && "bg-slate-700",
          ])}
        >
          <span className="v-thumb v-title grid place-items-center text-2xl text-primary">
            {props.episode.number}
          </span>
          <span className="min-w-0 flex-1 py-2">
            <span className="block text-sm font-semibold text-white">
              Episode {props.episode.number}
            </span>
            {props.episode.title && props.episode.title !== `Episode ${props.episode.number}` && (
              <span className="mt-0.5 block truncate text-xs text-gray-400">{props.episode.title}</span>
            )}
          </span>
          <span
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-full text-white",
              hasWatchedEpisode ? "border border-[#9b73f2]" : "bg-slate-700",
            )}
          >
            {hasWatchedEpisode ? <Check className="size-4" /> : <Play className="size-3.5 fill-current" />}
          </span>
        </div>
      </Link>
    );
  } else {
    return (
      <Link
        href={`${ROUTES.WATCH}?anime=${props.animeId}&ep=${props.episode.number}`}
      >
        <div
          className={cn([
            "flex gap-3 items-center justify-between w-full h-fit rounded-lg p-2.5 transition-all cursor-pointer text-xs md:text-sm font-medium",
            isSelected
              ? "bg-[#7c4fe0] text-white font-bold shadow-md ring-1 ring-[#7c4fe0]/50"
              : hasWatchedEpisode
                ? "bg-slate-900/80 text-gray-400 hover:bg-slate-800"
                : "bg-secondary/40 text-gray-300 hover:bg-secondary/70 hover:text-white",
          ])}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0">{`Episode ${props.episode.number}`}</span>
            {props.episode.title && props.episode.title !== `Episode ${props.episode.number}` && (
              <span className="text-xs opacity-75 line-clamp-1 font-normal">
                - {props.episode.title}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {(props.episode.hasSub ?? (props.subOrDub && props.episode.number <= props.subOrDub.sub)) && (
              <Captions className={`h-4 w-4 ${isSelected ? "text-white" : "text-gray-400"}`} />
            )}
            {(props.episode.hasDub ?? (props.subOrDub && props.episode.number <= props.subOrDub.dub)) && (
              <Mic className={`h-4 w-4 ${isSelected ? "text-white" : "text-gray-400"}`} />
            )}
          </div>
        </div>
      </Link>
    );
  }
};

export default EpisodeCard;
