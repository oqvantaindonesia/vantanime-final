import React from "react";
import Image from "next/image";

const Footer = () => {
  return (
    <footer className="mt-10 flex w-full flex-col items-center gap-4 border-t border-border px-6 pb-28 pt-10 text-center text-sm text-gray-400 lg:pb-10">
      <Image src="/vanta/word.webp" alt="Vantanime" width={156} height={24} unoptimized />
      <p className="max-w-md">
        Temukan, ikuti, dan tonton anime. Data judul dari AniList.
      </p>
      <p>
        Dibangun dari{" "}
        <a
          href="https://github.com/Dovakiin0/Kitsune"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-4"
        >
          Kitsune
        </a>{" "}
        (lisensi MIT)
      </p>
    </footer>
  );
};

export default Footer;
