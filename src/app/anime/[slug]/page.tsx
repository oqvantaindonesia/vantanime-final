"use client";
import React, { useState, useEffect } from "react";
import ToneImage from "@/components/vanta/tone-image";

import parse from "html-react-parser";
import Container from "@/components/container";
import AnimeCard from "@/components/anime-card";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import WatchButton from "@/components/watch-button";
import { IAnime } from "@/types/anime";
import AnimeCarousel from "@/components/anime-carousel";
import AnimeEpisodes from "@/components/anime-episodes";
import CharacterCard from "@/components/common/character-card";
import { ROUTES } from "@/constants/routes";
import WatchTrailer from "@/components/watch-trailer";
import Select, { ISelectOptions } from "@/components/common/select";
import {
  Ban,
  BookmarkCheck,
  CheckCheck,
  Hand,
  Heart,
  TvMinimalPlay,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useGetAnimeDetails } from "@/query/get-anime-details";
import Loading from "@/app/loading";
import { useAuthStore } from "@/store/auth-store";
import { toast } from "sonner";
import useBookMarks from "@/hooks/use-get-bookmark";

const SelectOptions: ISelectOptions[] = [
  {
    value: "plan to watch",
    label: "Mau Ditonton",
    icon: BookmarkCheck,
  },
  {
    value: "watching",
    label: "Lagi Ditonton",
    icon: TvMinimalPlay,
  },
  {
    value: "completed",
    label: "Tamat",
    icon: CheckCheck,
  },
  {
    value: "on hold",
    label: "Ditunda",
    icon: Hand,
  },
  {
    value: "dropped",
    label: "Berhenti",
    icon: Ban,
  },
];

const Page = () => {
  const { slug } = useParams();
  const { data: anime, isLoading } = useGetAnimeDetails(slug as string);
  const { auth } = useAuthStore();
  const { bookmarks, createOrUpdateBookMark } = useBookMarks({
    animeID: slug as string,
    page: 1,
    per_page: 1,
  });
  const normalizeStatus = (s?: string) =>
    s ? s.toLowerCase().replace(/_/g, " ").trim() : "";

  const [selected, setSelected] = useState(
    bookmarks?.[0]?.status ? normalizeStatus(bookmarks[0].status) : "",
  );

  useEffect(() => {
    const currentStatus = bookmarks?.[0]?.status;
    if (currentStatus) {
      const normalized = normalizeStatus(currentStatus);
      if (normalized !== selected) {
        setSelected(normalized);
      }
    }
  }, [bookmarks, selected]);

  const handleSelect = async (value: string) => {
    if (!auth) {
      return;
    }
    const previousSelected = selected;
    setSelected(value);

    try {
      await createOrUpdateBookMark(
        slug as string,
        anime?.anime.info.name!,
        anime?.anime.info.poster!,
        value,
      );
    } catch (error) {
      console.log(error);
      setSelected(previousSelected);
      toast.error("Error adding to list", { style: { background: "red" } });
    }
  };

  return isLoading || !anime ? (
    <Loading />
  ) : (
    <div className="w-full">
      <div className="v-detail relative w-full overflow-hidden">
        <ToneImage
          mobile={anime.anime.info.poster}
          desktop={anime.anime.info.bannerImage}
        />
        <div className="v-shade pointer-events-none absolute inset-0" />
        <WatchTrailer
          videoHref={anime.anime.info.promotionalVideos[0]?.source}
        />
      </div>
      <Container className="relative z-10 space-y-6 pb-20 md:space-y-10">
        <div className="-mt-24 flex gap-10 md:-mt-44 md:items-end">
          <div className="hidden md:block">
            <AnimeCard
              title={anime.anime.info.name}
              poster={anime.anime.info.poster}
              href={`${ROUTES.ANIME_DETAILS}/${anime.anime.info.id}`}
              displayDetails={false}
              variant="lg"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3 md:gap-4">
            <h1 className="v-title v-deal text-[1.85rem] leading-[1.04] text-white md:text-6xl">
              {anime.anime.info.name}
            </h1>
            <p className="v-deal flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-300 [animation-delay:60ms] md:text-base">
              {anime.anime.moreInfo.malscore !== "N/A" && (
                <b className="font-semibold text-[#f2b45c]">
                  ★ {(Number(anime.anime.moreInfo.malscore) / 10).toFixed(1)}
                </b>
              )}
              <span>{anime.anime.info.stats.type.replace(/_/g, " ")}</span>
              <span>{anime.anime.moreInfo.genres.slice(0, 3).join(", ")}</span>
            </p>
            <div className="v-deal line-clamp-4 text-sm leading-6 text-gray-400 [animation-delay:120ms] md:max-w-3xl md:text-base">
              {parse(anime.anime.info.description || "Belum ada sinopsis.")}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <WatchButton />
              {auth && (
                <Select
                  placeholder="Tambah ke daftar"
                  value={selected || normalizeStatus(bookmarks?.[0]?.status)}
                  options={SelectOptions}
                  onChange={handleSelect}
                  placeholderIcon={Heart}
                />
              )}
            </div>
          </div>
        </div>
        <Tabs defaultValue="episodes" className="w-full">
          <TabsList className="no-scrollbar flex w-full justify-start overflow-x-auto">
            <TabsTrigger value="episodes">Episode</TabsTrigger>
            <TabsTrigger value="overview">Detail</TabsTrigger>
            {anime.anime.info.charactersVoiceActors.length > 0 && (
              <TabsTrigger value="characters">Karakter</TabsTrigger>
            )}
            {anime.seasons.length > 0 && (
              <TabsTrigger value="relations">Terkait</TabsTrigger>
            )}
          </TabsList>

          <TabsContent
            value="overview"
            className="w-full grid md:grid-cols-5 grid-cols-1 gap-x-14 gap-y-7 mt-6"
          >
            <div className="md:col-span-2 flex flex-col gap-4 w-full">
              <h3 className="text-xl font-semibold">Info</h3>
              <div className="grid w-full grid-cols-[auto_1fr] gap-x-8 gap-y-2.5 text-sm md:text-base [&>h3]:text-gray-400">
                <h3>Tayang</h3>
                <span>{anime.anime.moreInfo.aired}</span>

                <h3>Skor</h3>
                <span>{anime.anime.info.stats.rating}</span>

                <h3>Genre</h3>
                <span>{anime.anime.moreInfo.genres.join(", ")}</span>

                <h3>Format</h3>
                <span>{anime.anime.info.stats.type}</span>

                <h3>Status</h3>
                <span>{anime.anime.moreInfo.status}</span>

                <h3>Studio</h3>
                <span>{anime.anime.moreInfo.studios}</span>
              </div>
            </div>
            <div className="md:col-span-3 flex flex-col gap-4">
              <h3 className="text-xl font-semibold">Sinopsis</h3>
              <div className="text-sm leading-6 text-gray-300 md:text-base">
                {parse(anime.anime.info.description || "")}
              </div>
            </div>
          </TabsContent>

          <TabsContent
            value="relations"
            className="w-full flex flex-col gap-5 "
          >
            <div className="v-grid">
              {anime.seasons.map((relation, idx) => {
                return (
                  !relation.isCurrent && (
                    <AnimeCard
                      key={idx}
                      title={relation.name}
                      subTitle={relation.title}
                      poster={relation.poster}
                      className="self-center justify-self-center"
                      href={`${ROUTES.ANIME_DETAILS}/${relation.id}`}
                    />
                  )
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="episodes" className="flex flex-col gap-5">
            <AnimeEpisodes animeId={anime.anime.info.id} />
          </TabsContent>
          {!!anime.anime.info.charactersVoiceActors.length && (
            <TabsContent
              value="characters"
              className="w-full flex flex-col gap-5 "
            >
              <div className="v-grid">
                {anime.anime.info.charactersVoiceActors.map(
                  (character, idx) => {
                    return (
                      <CharacterCard
                        key={idx}
                        character={character}
                        className="self-center justify-self-center"
                      />
                    );
                  },
                )}
              </div>
            </TabsContent>
          )}
        </Tabs>

        {!!anime.recommendedAnimes.length && (
          <AnimeCarousel
            anime={anime.recommendedAnimes as IAnime[]}
            title="Kalau Suka Ini"
            className="pt-6"
          />
        )}
      </Container>
    </div>
  );
  //eslint-disable-next-line
};

export default Page;
