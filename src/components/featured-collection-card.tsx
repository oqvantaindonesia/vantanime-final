import React from "react";
import Link from "next/link";
import Image from "next/image";
import { MediaList } from "@/types/miruro-api";
import { ROUTES } from "@/constants/routes";

type Props = {
  title: string;
  anime: MediaList[];
};

const FeaturedCollectionCard = (props: Props) => {
  if (!props.anime || props.anime.length < 3) return null;

  const cuts = [
    "left-0 w-[41%] [clip-path:polygon(0_0,100%_0,82%_100%,0_100%)]",
    "left-[34.5%] w-[37%] [clip-path:polygon(20%_0,100%_0,80%_100%,0_100%)]",
    "right-0 w-[34%] [clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)]",
  ];

  // Laid out like panels on a manga page, with slanted gutters.
  return (
    <div className="flex flex-col gap-3">
      <div className="relative h-48 w-full overflow-hidden rounded-2xl md:h-64">
        {props.anime.slice(0, 3).map((item, index) => {
          const title = item.title?.english || item.title?.romaji || item.title?.native || "Untitled";
          const poster = item.coverImage?.extraLarge || item.coverImage?.large || "";
          return (
            <Link
              key={item.id || index}
              href={`${ROUTES.ANIME_DETAILS}/${item.id}`}
              className={`group absolute inset-y-0 bg-secondary ${cuts[index]}`}
            >
              <Image
                src={poster}
                alt={title}
                width={300}
                height={420}
                unoptimized
                className="h-full w-full object-cover object-[50%_20%] grayscale-[.85] transition duration-500 group-hover:scale-105 group-hover:grayscale-0 group-active:grayscale-0"
              />
            </Link>
          );
        })}
      </div>
      <h3 className="text-[15px] font-semibold text-white">{props.title}</h3>
    </div>
  );
};

export default FeaturedCollectionCard;
