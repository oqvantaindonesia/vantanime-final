"use client";

import React from "react";
import { CirclePlay } from "lucide-react";
import { ROUTES } from "@/constants/routes";

import { usePathname } from "next/navigation";
import { ButtonLink } from "./common/button-link";
import { useHasAnimeWatched } from "@/hooks/use-is-anime-watched";

import { useGetLastEpisodeWatched } from "@/hooks/use-get-last-episode-watched";

const WatchButton = () => {
  const pathName = usePathname();
  const animeId = pathName.split("/")[2];

  const { hasWatchedAnime } = useHasAnimeWatched(animeId);
  const latestEpisodeWatched = useGetLastEpisodeWatched(animeId);

  return (
    <ButtonLink
      href={
        !hasWatchedAnime
          ? `${ROUTES.WATCH}?anime=${animeId}`
          : `${ROUTES.WATCH}?anime=${animeId}&episode=${latestEpisodeWatched}`
      }
      className="h-[3.25rem] flex-1 px-8 text-base font-bold md:flex-none"
      LeftIcon={CirclePlay}
    >
      {hasWatchedAnime ? "Lanjutkan" : "Mulai Nonton"}
    </ButtonLink>
  );
};

export default WatchButton;
