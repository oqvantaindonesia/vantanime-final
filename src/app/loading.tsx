import React from "react";

const Loading = () => {
  return (
    <div className="flex h-screen w-full items-center justify-center" role="status" aria-label="Memuat">
      <svg className="v-loader" viewBox="-60 -36 120 72" aria-hidden>
        <ellipse rx="48" ry="17" transform="rotate(-20)" pathLength={100} />
        <g>
          <path d="M0-13C.6-2.5 1.2-1.2 9 0 1.2 1.2.6 2.5 0 13-.6 2.5-1.2 1.2-9 0-1.2-1.2-.6-2.5 0-13Z" />
        </g>
      </svg>
    </div>
  );
};

export default Loading;
