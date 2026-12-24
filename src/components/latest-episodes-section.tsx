"use client";

import React, { useState } from "react";
import Container from "./container";
import Link from "next/link";
import Image from "next/image";
import { Play } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import BlurFade from "./ui/blur-fade";
import { useGetRecentAnime } from "@/query/get-recent-anime";
import SectionHead from "./vanta/section-head";

type Props = {
  loading?: boolean;
};

const LatestEpisodesAnime = ({ loading: initialLoading }: Props) => {
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching } = useGetRecentAnime(page, 14);

  const episodesList = data?.results || [];
  const hasNextPage = data?.hasNextPage ?? false;

  if (isLoading || isFetching || initialLoading || !episodesList.length) {
    return <LoadingSkeleton />;
  }

  return (
    <Container className="flex flex-col gap-4 py-5 md:gap-6 md:py-9">
      <SectionHead
        title="Update Terbaru"
        onPrev={() => setPage((p) => Math.max(p - 1, 1))}
        onNext={() => setPage((p) => p + 1)}
        canPrev={page > 1}
        canNext={hasNextPage}
      />
      <div className="grid gap-2 sm:grid-cols-2 md:gap-3 lg:grid-cols-3">
        {episodesList.map((anime, idx) => {
          const title =
            anime.title?.english || anime.title?.romaji || anime.title?.native || "Untitled";
          const poster =
            anime.coverImage?.extraLarge || anime.coverImage?.large || "";
          const epNum = anime.episodes || 1;

          return (
            <BlurFade key={`${anime.id}-${idx}`} delay={idx * 0.03} inView>
              <Link
                href={`${ROUTES.WATCH}?anime=${anime.id}&ep=${epNum}`}
                className="group flex items-center gap-3 overflow-hidden rounded-2xl bg-card pr-3 transition-colors hover:bg-secondary active:bg-secondary"
              >
                <span className="v-thumb">
                  <Image src={poster} alt="" width={104} height={64} unoptimized className="h-full w-full object-cover object-[50%_22%] transition-transform duration-500 group-hover:scale-110" />
                </span>
                <span className="min-w-0 flex-1 py-2">
                  <span className="line-clamp-2 text-sm font-semibold leading-tight text-white">{title}</span>
                  <span className="mt-1 block truncate text-xs text-gray-400">
                    Episode {epNum}
                    {anime.format ? ` • ${anime.format.replace(/_/g, " ")}` : ""}
                  </span>
                </span>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-700 text-white">
                  <Play className="size-3.5 fill-current" />
                </span>
              </Link>
            </BlurFade>
          );
        })}
      </div>
    </Container>
  );
};

const LoadingSkeleton = () => (
  <Container className="flex flex-col gap-4 py-5 md:gap-6 md:py-9">
    <div className="v-bone h-7 w-44 rounded-lg"></div>
    <div className="grid gap-2 sm:grid-cols-2 md:gap-3 lg:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="v-bone h-16 rounded-2xl md:h-20"></div>
      ))}
    </div>
  </Container>
);

export default LatestEpisodesAnime;
