"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Input } from "./ui/input";
import { Search } from "lucide-react";
import EpisodeCard from "./common/episode-card";
import { useGetAllEpisodes } from "@/query/get-all-episodes";
import { Episode } from "@/types/episodes";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

type Props = {
  animeId: string;
};

const AnimeEpisodes = ({ animeId }: Props) => {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [allEpisodes, setAllEpisodes] = useState<Episode[]>([]);
  const [ranges, setRanges] = useState<string[]>([]);
  const [selectedRange, setSelectedRange] = useState<string>("");

  const { data, isLoading } = useGetAllEpisodes(animeId);

  useEffect(() => {
    if (data) {
      const episodes = data.episodes;
      setAllEpisodes(episodes);

      if (episodes.length > 50) {
        // Calculate ranges
        const rangesArray = [];
        for (let i = 0; i < episodes.length; i += 50) {
          const start = i + 1;
          const end = Math.min(i + 50, episodes.length);
          rangesArray.push(`${start}-${end}`);
        }
        setRanges(rangesArray);
        setSelectedRange(rangesArray[0]);

        // Filter the first range directly from episodes
        const filteredEpisodes = episodes.filter(
          (_, index) => index + 1 >= 1 && index + 1 <= 50,
        );
        setEpisodes(filteredEpisodes);
      } else {
        setEpisodes(episodes);
      }
    }
  }, [data]);

  const handleRangeChange = (range: string) => {
    setSelectedRange(range);

    const [start, end] = range.split("-").map(Number);
    const filteredEpisodes = allEpisodes.filter(
      (_, index) => index + 1 >= start && index + 1 <= end,
    );
    setEpisodes(filteredEpisodes);
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value.toLowerCase();
    if (!query) {
      // Reset episodes to the selected range
      const [start, end] = selectedRange.split("-").map(Number);
      const filteredEpisodes = allEpisodes.filter(
        (_, index) => index + 1 >= start && index + 1 <= end,
      );
      setEpisodes(filteredEpisodes);
    } else {
      const filteredEpisodes = episodes.filter((episode, index) => {
        return (
          (index + 1).toString().includes(query) ||
          episode.title.toLowerCase().includes(query) ||
          "episode".includes(query.trim())
        );
      });
      setEpisodes(filteredEpisodes);
    }
  };

  return (
    <>
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-semibold">Episode</h3>
        <div className="flex items-center gap-2">
          {ranges.length > 0 && (
            <Select onValueChange={handleRangeChange} value={selectedRange}>
              <SelectTrigger className="w-[180px]">
                <SelectValue
                  className="text-white"
                  placeholder="Select Range"
                />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {ranges.map((range) => (
                    <SelectItem key={range} value={range}>
                      {range}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          )}
          <div className="relative max-w-[21.875rem] ">
            <Search className="absolute inset-y-0 left-2 m-auto h-4 w-4" />
            <Input
              placeholder="Cari episode..."
              className="w-full pl-8 text-white"
              onChange={handleSearch}
            />
          </div>
        </div>
      </div>
      <div className="grid w-full gap-2 sm:grid-cols-2 md:gap-3 lg:grid-cols-3">
        {episodes.map((episode, idx) => (
          <EpisodeCard
            episode={episode}
            key={idx}
            className="self-center justify-self-center"
            animeId={animeId}
          />
        ))}
        {!episodes.length && !isLoading && (
          <div className="col-span-full flex items-center justify-center py-10 bg-slate-900 rounded-md">
            Belum ada episode
          </div>
        )}
        {isLoading &&
          Array.from({ length: 14 }).map((_, idx) => (
            <div
              key={idx}
              className={cn([
                "v-bone h-16 w-full rounded-2xl",
                "self-center justify-self-center",
              ])}
            ></div>
          ))}
      </div>
    </>
  );
};

export default AnimeEpisodes;
