"use client";

import React from "react";
import { ROUTES } from "@/constants/routes";
import AnimeCard from "@/components/anime-card";

import BlurFade from "@/components/ui/blur-fade";
import { useRouter, useSearchParams } from "next/navigation";
import { useGetSearchAnimeResults } from "@/query/get-search-results";
import Pagination from "@/components/common/pagination";
import { useAnimeSearchParams } from "@/hooks/use-anime-search-params";
import Select from "@/components/common/select";
import {
  statuses,
  types,
  ratings,
  seasons,
  languages,
  sort,
  genres,
} from "@/constants/search-filters";
import { SearchAnimeParams } from "@/types/anime";
import Button from "@/components/common/custom-button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import {
  Compass,
  GraduationCap,
  Heart,
  Laugh,
  Sparkle,
  Swords,
  type LucideIcon,
} from "lucide-react";

// The first six get an icon tile, the rest stay as chips.
const GENRE_ICONS: Record<string, LucideIcon> = {
  action: Swords,
  adventure: Compass,
  fantasy: Sparkle,
  comedy: Laugh,
  romance: Heart,
  school: GraduationCap,
};
const ICON_ORDER = Object.keys(GENRE_ICONS);
const genreStyle =
  "border border-transparent bg-secondary text-gray-300 hover:bg-slate-700 hover:text-white data-[state=on]:border-[#9b73f2] data-[state=on]:bg-slate-700 data-[state=on]:text-white";

const SearchResults = () => {
  const params = useAnimeSearchParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const displayPhrase = params.q.replace(/^"+|"+$/g, "").trim();

  const { data: searchResults, isLoading } = useGetSearchAnimeResults(params);

  const [filters, setFilters] = React.useState<SearchAnimeParams>({
    q: params.q,
    page: params.page,
    type: params.type || "",
    status: params.status || "",
    rated: params.rated || "",
    season: params.season || "",
    language: params.language || "",
    sort: params.sort || "",
    genres: params.genres || "",
  });

  React.useEffect(() => {
    setFilters({
      q: params.q,
      page: params.page,
      type: params.type || "",
      status: params.status || "",
      rated: params.rated || "",
      season: params.season || "",
      language: params.language || "",
      sort: params.sort || "",
      genres: params.genres || "",
    });
  }, [params]);

  const handleNextPage = () => {
    if (searchResults?.hasNextPage) {
      handlePageChange((params.page || 1) + 1);
    }
  };

  const handlePreviousPage = () => {
    if ((params.page || 1) > 1) {
      handlePageChange((params.page || 1) - 1);
    }
  };

  const handlePageChange = (pageNumber: number) => {
    if (pageNumber < 1) return;
    const _params = new URLSearchParams(searchParams.toString());
    _params.set("page", pageNumber.toString());
    router.push(`/search?${_params.toString()}`);
  };

  const onChange = (key: keyof typeof filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    const nextParams = new URLSearchParams();
    const merged = { ...filters, q: params.q };

    Object.entries(merged).forEach(([key, value]) => {
      if (typeof value === "string" && value.trim() !== "") {
        nextParams.set(key, value);
      } else if (typeof value === "number" && !isNaN(value)) {
        nextParams.set(key, value.toString());
      }
    });

    nextParams.delete("page");

    router.push(`/search?${nextParams.toString()}`);
  };

  const resetFilters = () => {
    setFilters({
      q: params.q,
      page: 1,
      type: "",
      status: "",
      rated: "",
      season: "",
      language: "",
      sort: "",
      genres: "",
    });
    router.push(params.q ? `/search?q=${encodeURIComponent(params.q)}` : '/search?q=""');
  };

  return (
    <div className="flex flex-col gap-6 mt-20 lg:mt-28 pb-20 min-h-[75vh]">
      <div className="bg-card rounded-2xl p-5 flex flex-col gap-4">
        <p className="text-lg font-semibold">Filter</p>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3 [&>button]:w-full sm:[&>button]:w-[180px]">
          <Select
            options={types}
            placeholder="Format"
            value={filters.type}
            onChange={(val) => onChange("type", val)}
          />
          <Select
            options={statuses}
            placeholder="Status"
            value={filters.status}
            onChange={(val) => onChange("status", val)}
          />
          <Select
            options={ratings}
            placeholder="Rating usia"
            value={filters.rated}
            onChange={(val) => onChange("rated", val)}
          />
          <Select
            options={seasons}
            placeholder="Musim"
            value={filters.season}
            onChange={(val) => onChange("season", val)}
          />
          <Select
            options={languages}
            placeholder="Bahasa"
            value={filters.language}
            onChange={(val) => onChange("language", val)}
          />
          <Select
            options={sort}
            placeholder="Urutkan"
            value={filters.sort}
            onChange={(val) => onChange("sort", val)}
          />
        </div>
        <div>
          <p className="text-lg font-semibold">Genre</p>
          <ToggleGroup
            type="multiple"
            className="mt-3 flex-col items-stretch gap-3"
            value={filters.genres?.split(",") || []}
            onValueChange={(value) => {
              onChange("genres", value.filter(Boolean).join(","));
            }}
          >
            <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
              {genres
                .filter((genre) => genre.value in GENRE_ICONS)
                .sort((a, b) => ICON_ORDER.indexOf(a.value) - ICON_ORDER.indexOf(b.value))
                .map((genre) => {
                  const Icon = GENRE_ICONS[genre.value];
                  return (
                    <ToggleGroupItem
                      value={genre.value}
                      key={genre.value}
                      className={cn(genreStyle, "v-genre h-[5.25rem] flex-col gap-2.5 rounded-2xl text-[13px] [&_svg]:size-7")}
                    >
                      <Icon strokeWidth={1.7} className="text-primary" />
                      {genre.label}
                    </ToggleGroupItem>
                  );
                })}
            </div>
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
              {genres
                .filter((genre) => !(genre.value in GENRE_ICONS))
                .map((genre) => (
                  <ToggleGroupItem
                    value={genre.value}
                    key={genre.value}
                    className={cn(genreStyle, "h-9 shrink-0 rounded-full px-4")}
                  >
                    {genre.label}
                  </ToggleGroupItem>
                ))}
            </div>
          </ToggleGroup>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            className="w-[6.25rem] hover:bg-[#7c4fe0] bg-[#7c4fe0] text-white"
            onClick={applyFilters}
          >
            Terapkan
          </Button>
          <Button
            size="sm"
            className="w-[6.25rem]"
            onClick={resetFilters}
            variant="link"
          >
            Reset
          </Button>
        </div>
      </div>
      <div className="v-title text-xl md:text-3xl">
        {displayPhrase === "" ? (
          "Semua Anime"
        ) : (
          <>
            Hasil untuk{" "}
            <span className="font-[800]">&quot;{params.q}&quot;</span>
          </>
        )}
      </div>
      {isLoading && (
        <div className="v-grid">
          {[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1].map((_, idx) => {
            return (
              <div
                key={idx}
                className="v-bone aspect-[0.72] w-full rounded-xl"
              ></div>
            );
          })}
        </div>
      )}
      <div className="v-grid">
        {searchResults?.animes.map((anime, idx) => (
          <BlurFade key={idx} delay={idx * 0.05} inView>
            <AnimeCard
              title={anime.name}
              format={anime.type}
              poster={anime.poster}
              href={`${ROUTES.ANIME_DETAILS}/${anime.id}`}
              className="self-center justify-self-center"
              showGenre={false}
            />
          </BlurFade>
        ))}
      </div>
      {searchResults && searchResults.totalPages && (
        <Pagination
          totalPages={searchResults?.totalPages}
          currentPage={params.page}
          handleNextPage={handleNextPage}
          handlePageChange={handlePageChange}
          handlePreviousPage={handlePreviousPage}
        />
      )}
    </div>
  );
};

export default SearchResults;
