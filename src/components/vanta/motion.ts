export const calm = () =>
  typeof window === "undefined" ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function tween(ms: number, fn: (k: number) => void) {
  return new Promise<void>((done) => {
    let start: number | undefined;
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      done();
    };
    const frame = (t: number) => {
      if (ended) return;
      start ??= t;
      const k = Math.min(1, (t - start) / ms);
      fn(k);
      if (k < 1) requestAnimationFrame(frame);
      else end();
    };
    requestAnimationFrame(frame);
    setTimeout(() => {
      if (!ended) fn(1);
      end();
    }, ms + 1500);
  });
}

/** Same-origin copy of a remote image, so WebGL may read it. */
export const sameOrigin = (url: string, width = 1080) =>
  url.startsWith("/") ? url : `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75`;
