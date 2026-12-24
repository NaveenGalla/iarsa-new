"use client";
import { useEffect, useRef } from "react";
import type { MotionValue } from "framer-motion";

// Keep a single in-flight seek. When the decoder finishes, skip directly to
// the newest requested frame so a trackpad fling never queues stale frames.
export function ScrollFilm({
  progress,
  src,
  poster,
  onError,
}: {
  progress: MotionValue<number>;
  src: string;
  poster: string;
  onError: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current!;
    let frame = 0;
    function seek() {
      frame = 0;
      if (
        video.seeking ||
        video.readyState < 1 ||
        !Number.isFinite(video.duration)
      )
        return;
      const time = Math.max(
        0,
        Math.min(video.duration - 1 / 30, progress.get() * video.duration),
      );
      if (Math.abs(time - video.currentTime) > 1 / 60) video.currentTime = time;
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(seek);
    }
    const unsubscribe = progress.on("change", schedule);
    video.addEventListener("loadedmetadata", schedule);
    video.addEventListener("seeked", schedule);
    video.addEventListener("canplay", schedule);
    schedule();
    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
      video.removeEventListener("loadedmetadata", schedule);
      video.removeEventListener("seeked", schedule);
      video.removeEventListener("canplay", schedule);
    };
  }, [progress]);
  return (
    <video
      className="scrollFilm"
      ref={ref}
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      disableRemotePlayback
      aria-hidden="true"
      poster={poster}
      src={src}
      onError={onError}
    />
  );
}
