import Container from "./container";
import React, { useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { useGetAnimeSchedule } from "@/query/get-anime-schedule";
import Link from "next/link";
import Image from "next/image";
import { ROUTES } from "@/constants/routes";
import { Clock } from "lucide-react";

function AnimeSchedule() {
  const currentDate = new Date();
  const baseDays = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  const currentDayIndex = currentDate.getDay();
  const daysOfWeek = [
    ...baseDays.slice(currentDayIndex),
    ...baseDays.slice(0, currentDayIndex),
  ];
  const currentDay = daysOfWeek[0];
  const [currentSelectedTab, setCurrentSelectedTab] =
    React.useState<string>(currentDay);

  const defaultTab = currentDay;

  const selectedDate = useMemo(() => {
    const date = getDateForWeekday(currentSelectedTab);
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }, [currentSelectedTab]);

  const { isLoading, data } = useGetAnimeSchedule(selectedDate);

  function getDateForWeekday(targetDay: string) {
    const offset = Math.max(0, daysOfWeek.indexOf(targetDay));
    const date = new Date(currentDate);
    date.setDate(currentDate.getDate() + offset);
    return date;
  }

  return (
    <Container className="flex flex-col gap-4 py-5 items-start md:gap-6 md:py-9">
      <h2 className="v-title text-xl text-white md:text-3xl">Jadwal Rilis</h2>

      <Tabs
        orientation="horizontal"
        defaultValue={defaultTab}
        onValueChange={(val) => setCurrentSelectedTab(val)}
        value={currentSelectedTab}
        className="w-full flex flex-col gap-4"
      >
        {/* Day strip */}
        <TabsList className="grid w-full grid-cols-7 gap-1 border-none p-0 md:gap-2">
          {daysOfWeek.map((day) => {
            const dateObj = getDateForWeekday(day);
            const isToday = day === currentDay;

            return (
              <TabsTrigger
                key={day}
                value={day}
                className="v-day"
              >
                <span className="text-[11px] md:text-sm">
                  {isToday ? "Hari ini" : dateObj.toLocaleDateString("id-ID", { weekday: "short" })}
                </span>
                <span className="v-title text-lg text-white md:text-2xl">{dateObj.getDate()}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {/* Schedule Cards Content */}
        <div className="flex-1 w-full min-h-[300px]">
          {isLoading ? (
            <LoadingSkeleton />
          ) : (
            daysOfWeek.map((day) => (
              <TabsContent key={day} value={day} className="mt-0">
                {day === currentSelectedTab && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 md:gap-3 w-full">
                    {data?.scheduledAnimes.map((anime, idx) => {
                      const timeFormatted = new Date(
                        anime.airingTimestamp,
                      ).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      });

                      return (
                        <div
                          key={`${anime.id}-${anime.episode}-${idx}`}
                          className="group relative flex flex-row items-center gap-3 overflow-hidden rounded-2xl bg-card pr-2 transition-colors hover:bg-secondary"
                        >
                          {/* Small Poster Thumbnail */}
                          {anime.poster ? (
                            <div className="v-thumb md:h-24 md:w-32">
                              <Image
                                src={anime.poster}
                                alt={anime.name}
                                fill
                                className="object-cover object-[50%_22%] transition duration-500 group-hover:scale-110"
                                unoptimized
                              />
                            </div>
                          ) : (
                            <div className="v-thumb flex items-center justify-center md:h-24 md:w-32">
                              <Clock className="h-6 w-6 text-gray-500" />
                            </div>
                          )}

                          {/* Info Column */}
                          <div className="min-w-0 flex-1 py-2">
                            <span className="v-title text-base text-primary">{timeFormatted}</span>
                            <h3 className="line-clamp-2 text-sm font-semibold leading-tight text-white">
                              <Link href={`${ROUTES.ANIME_DETAILS}/${anime.id}`} className="after:absolute after:inset-0">
                                {anime.name}
                              </Link>
                            </h3>
                          </div>
                          <span className="v-tag shrink-0">Ep {anime.episode}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </TabsContent>
            ))
          )}
        </div>
      </Tabs>
    </Container>
  );
}

const LoadingSkeleton = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 md:gap-3 w-full">
    {[1, 2, 3, 4, 5, 6].map((idx) => (
      <div key={idx} className="v-bone h-16 rounded-2xl md:h-24"></div>
    ))}
  </div>
);

export default AnimeSchedule;
