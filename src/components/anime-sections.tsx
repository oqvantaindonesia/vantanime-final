"use client";

import React from "react";
import Container from "./container";
import AnimeCard from "./anime-card";

import BlurFade from "./ui/blur-fade";
import { MediaList } from "@/types/miruro-api";
import { ROUTES } from "@/constants/routes";

import SectionHead from "./vanta/section-head";
import Rail from "./vanta/rail";

type Props = {
  animeList: MediaList[];
  loading: boolean;
  title: string;
  page?: number;
  hasNextPage?: boolean;
  onPageChange?: (newPage: number) => void;
  ranked?: boolean;
};

const AnimeSections = ({
  animeList,
  loading,
  title: sectionTitle,
  page = 1,
  hasNextPage = false,
  onPageChange,
  ranked = false,
}: Props) => {
  if (loading || !animeList?.length) return <LoadingSkeleton />;
  return (
    <Container className="flex flex-col gap-4 py-5 md:gap-6 md:py-9">
      <SectionHead
        title={sectionTitle}
        onPrev={onPageChange && (() => onPageChange(Math.max(page - 1, 1)))}
        onNext={onPageChange && (() => onPageChange(page + 1))}
        canPrev={page > 1}
        canNext={hasNextPage}
      />
      <Rail>
        {animeList.map((anime, idx) => {
          const title =
            anime.title?.english || anime.title?.romaji || anime.title?.native || "Untitled";
          const poster =
            anime.coverImage?.extraLarge || anime.coverImage?.large || "";

          return (
            <BlurFade key={`${anime.id}-${idx}`} delay={idx * 0.03} inView>
              <AnimeCard
                title={title}
                rank={ranked ? (page - 1) * 14 + idx + 1 : undefined}
                format={anime.format}
                score={anime.averageScore}
                poster={poster}
                className="self-center justify-self-center"
                href={`${ROUTES.ANIME_DETAILS}/${anime.id}`}
              />
            </BlurFade>
          );
        })}
      </Rail>
    </Container>
  );
};

const LoadingSkeleton = () => {
  return (
    <Container className="flex flex-col gap-4 py-5 md:gap-6 md:py-9">
      <div className="h-10 w-[15.625rem] animate-pulse bg-slate-700"></div>
      <div className="v-grid v-rail">
        {[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1].map((_, idx) => {
          return (
            <div
              key={idx}
              className="v-bone aspect-[0.72] w-full rounded-xl"
            ></div>
          );
        })}
      </div>
    </Container>
  );
};

export default AnimeSections;
