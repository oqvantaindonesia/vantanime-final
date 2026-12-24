import AnimeCard from "@/components/anime-card";
import Pagination from "@/components/common/pagination";
import { ROUTES } from "@/constants/routes";
import useBookMarks from "@/hooks/use-get-bookmark";
import React from "react";

type Props = {
  status: string;
  userId?: string;
};

function AnimeLists({ status, userId }: Props) {
  const [currentPage, setPage] = React.useState(1);

  const { bookmarks, totalPages, isLoading } = useBookMarks({
    status: status,
    userId: userId,
    page: currentPage,
    per_page: 8,
  });

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setPage((prevPage) => prevPage + 1);
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setPage((prevPage) => prevPage - 1);
    }
  };

  const handlePageChange = (pageNumber: number) => {
    if (pageNumber < 1 || pageNumber > totalPages) return;
    setPage(pageNumber);
  };

  if (isLoading) {
    return (
      <div className="v-grid mt-5">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
          <div
            key={idx}
            className="v-bone aspect-[0.72] w-full rounded-xl"
          ></div>
        ))}
      </div>
    );
  }

  return bookmarks && bookmarks.length > 0 ? (
    <>
      <div className="v-grid mt-5">
        {bookmarks.map((bookmark) => {
          const latestEpisode = bookmark.expand.watchHistory
            ? bookmark.expand.watchHistory.sort(
                (a, b) => b.episodeNumber - a.episodeNumber,
              )[0]
            : null;

          const url = latestEpisode
            ? `${ROUTES.WATCH}?anime=${bookmark.animeId}&ep=${latestEpisode.episodeNumber}`
            : `${ROUTES.ANIME_DETAILS}/${bookmark.animeId}`;

          return (
            <AnimeCard
              key={bookmark.id}
              displayDetails={true}
              poster={bookmark.thumbnail}
              title={bookmark.animeTitle}
              href={`${url}`}
              watchDetail={latestEpisode}
            />
          );
        })}
      </div>
      {totalPages > 1 && (
        <Pagination
          totalPages={totalPages}
          handleNextPage={handleNextPage}
          handlePageChange={handlePageChange}
          handlePreviousPage={handlePreviousPage}
          currentPage={currentPage}
        />
      )}
    </>
  ) : (
    <div className="flex justify-center items-center h-64">
      <p className="text-gray-400">Belum ada anime di daftar ini</p>
    </div>
  );
}

export default AnimeLists;
