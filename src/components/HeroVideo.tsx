import { useEffect, useRef, useState } from "react";
import heroPoster from "@/assets/hero-video-poster.avif";

export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const playPendingRef = useRef(false);
  const [muted, setMuted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const playsRef = useRef(0);
  const hasStartedRef = useRef(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    playsRef.current = 0;
    setFinished(false);
    setUserPaused(false);
    hasStartedRef.current = false;
    v.muted = false;
    v.defaultMuted = false;
    v.volume = 1;
    setMuted(false);
    v.pause();
    v.currentTime = 0;
  }, []);

  // First pass: start with sound only when the video is in view. Scroll and
  // touch listeners retry the same unmuted play request on every device.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const playFirstPass = (event?: Event) => {
      if (event?.target instanceof Element && event.target.closest("button")) return;
      const rect = v.getBoundingClientRect();
      const visibleHeight = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
      const inView = visibleHeight > Math.min(rect.height * 0.25, 120);
      if (!inView || hasStartedRef.current || playsRef.current > 0 || userPaused || playPendingRef.current) return;
      v.muted = false;
      v.defaultMuted = false;
      v.volume = 1;
      playPendingRef.current = true;
      void v.play().then(() => {
        hasStartedRef.current = true;
        setMuted(false);
      }).catch(() => {
        // Never substitute a muted first pass. Retry on the visitor's next
        // scroll/touch/click while this section remains visible.
        hasStartedRef.current = false;
      }).finally(() => {
        playPendingRef.current = false;
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) playFirstPass();
      },
      { threshold: 0.25 },
    );
    observer.observe(v);

    window.addEventListener("scroll", playFirstPass, { passive: true });
    window.addEventListener("wheel", playFirstPass, { passive: true });
    window.addEventListener("touchmove", playFirstPass, { passive: true });
    window.addEventListener("touchend", playFirstPass, { passive: true });
    window.addEventListener("pointerdown", playFirstPass);
    window.addEventListener("pointerup", playFirstPass);
    window.addEventListener("keydown", playFirstPass);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", playFirstPass);
      window.removeEventListener("wheel", playFirstPass);
      window.removeEventListener("touchmove", playFirstPass);
      window.removeEventListener("touchend", playFirstPass);
      window.removeEventListener("pointerdown", playFirstPass);
      window.removeEventListener("pointerup", playFirstPass);
      window.removeEventListener("keydown", playFirstPass);
    };
  }, [userPaused]);

  const handleEnded = () => {
    const v = videoRef.current;
    if (!v) return;
    playsRef.current += 1;
    if (playsRef.current === 1) {
      // Replay exactly once, muted.
      v.muted = true;
      setMuted(true);
      v.currentTime = 0;
      v.play().catch(() => {});
    } else {
      // Second pass done — hold on the final frame.
      v.pause();
      if (Number.isFinite(v.duration) && v.duration > 0) {
        v.currentTime = Math.max(0, v.duration - 0.04);
      }
      setFinished(true);
    }
  };

  const toggleSound = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted) v.volume = 1;
    setMuted(v.muted);
  };

  const togglePause = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      setUserPaused(false);
      v.play().then(() => { hasStartedRef.current = true; }).catch(() => {});
    } else {
      v.pause();
      setUserPaused(true);
    }
  };

  const replay = () => {
    const v = videoRef.current;
    if (!v) return;
    playsRef.current = 0;
    setFinished(false);
    setUserPaused(false);
    hasStartedRef.current = true;
    v.muted = false;
    v.volume = 1;
    setMuted(false);
    v.currentTime = 0;
    v.play().catch(() => {});
  };

  return (
    <div
      className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl bg-navy shadow-elegant ring-1 ring-black/5 lg:bg-transparent lg:shadow-card lg:ring-0"
    >
      <video
        ref={videoRef}
        className="block h-auto w-full"
        poster={heroPoster}
        width={720}
        height={1280}
        playsInline
        disablePictureInPicture
        /* The poster is the first paint; the video bytes are only fetched
           once playback is requested (in-view or user interaction). */
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
        aria-label="Texas Bath Solutions shower remodel walkthrough video"
      >
        <source src="/texas-bath-solutions-hero.mp4" type="video/mp4" />
        <source src="/texas-bath-solutions-hero.webm" type="video/webm" />
      </video>


      <button
        type="button"
        onClick={toggleSound}
        className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-black/75"
        aria-label={muted ? "Unmute video" : "Mute video"}
      >
        {muted ? "🔇 Muted" : "🔊 Sound on"}
      </button>

      <button
        type="button"
        onClick={togglePause}
        className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/75"
        aria-label={isPlaying ? "Pause video" : "Play video"}
      >
        {!isPlaying ? (
          <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
          </svg>
        )}
      </button>

      {finished && (
        <button
          type="button"
          onClick={replay}
          className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors hover:bg-black/30"
          aria-label="Play video again"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 shadow-elegant">
            <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7 fill-navy" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}

