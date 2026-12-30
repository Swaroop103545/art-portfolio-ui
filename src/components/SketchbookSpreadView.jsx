import { useCallback, useEffect, useRef, useState } from "react";
import { resolveImageUrl } from "../utils/api.js";

const FLIP_DURATION_MS = 820;

function LeftArtworkPage({ artwork, totalCount, onInspect, roundedClass = "" }) {
  return (
    <div
      className={`p-5 sm:p-8 lg:p-10 flex flex-col justify-between h-full ${roundedClass}`}
      style={{ background: "var(--bg-paper)" }}
    >
      <div
        className="flex items-center justify-between font-mono-atelier text-[10px] uppercase tracking-[0.2em] mb-4"
        style={{ color: "var(--ink-muted)" }}
      >
        <span>Sketchbook Folio</span>
        <span>
          Plate {artwork.plate} / {String(totalCount).padStart(2, "0")}
        </span>
      </div>

      <button
        type="button"
        onClick={() => onInspect?.(artwork)}
        className="relative group w-full aspect-[4/4.2] rounded-lg overflow-hidden cursor-zoom-in mx-auto shadow-md border"
        style={{ background: "#f5efe5", borderColor: "var(--line)" }}
      >
        <div className="corner-mount corner-mount-tl" aria-hidden="true" />
        <div className="corner-mount corner-mount-tr" aria-hidden="true" />
        <div className="corner-mount corner-mount-bl" aria-hidden="true" />
        <div className="corner-mount corner-mount-br" aria-hidden="true" />

        <img
          src={resolveImageUrl(artwork.imageUrl)}
          alt={`${artwork.title} — ${artwork.medium}`}
          className="w-full h-full object-contain p-3 transition-transform duration-500 group-hover:scale-105"
        />
        <span
          className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-mono-atelier uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ background: "rgba(27,24,21,0.84)", color: "#fffaf2" }}
        >
          Inspect with Loupe ⊕
        </span>
      </button>

      <div
        className="mt-4 flex items-center justify-between font-mono-atelier text-[10px]"
        style={{ color: "var(--ink-muted)" }}
      >
        <span>{artwork.medium}</span>
        <span>{artwork.date}</span>
      </div>
    </div>
  );
}

function RightStoryPage({
  artwork,
  onInspect,
  onPrev,
  onNext,
  roundedClass = "",
  interactive = true,
}) {
  return (
    <div
      className={`p-6 sm:p-9 lg:p-12 flex flex-col justify-between relative h-full ${roundedClass}`}
      style={{ background: "var(--bg-card)" }}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-6">
          <span
            className="px-3 py-1 rounded-full font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
            style={{
              background: "var(--accent-soft)",
              color: "var(--accent)",
            }}
          >
            {artwork.category}
          </span>
          <span className="atelier-stamp px-2.5 py-1 rounded text-[9px] font-mono-atelier uppercase tracking-widest">
            Original
          </span>
        </div>

        <h3 className="font-editorial text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.08] tracking-tight">
          {artwork.title}
        </h3>

        <div
          className="w-16 h-px my-6"
          style={{ background: "var(--accent)" }}
        />

        <p
          className="text-sm sm:text-base leading-[1.85] font-light"
          style={{ color: "var(--ink-soft)" }}
        >
          {artwork.story}
        </p>

        <div
          className="mt-7 pt-5 border-t grid grid-cols-2 gap-4 font-mono-atelier text-[11px]"
          style={{ borderColor: "var(--line)" }}
        >
          <div>
            <div
              className="text-[9px] uppercase tracking-[0.2em]"
              style={{ color: "var(--ink-muted)" }}
            >
              Medium
            </div>
            <div className="mt-1">Graphite on Paper</div>
          </div>
          <div>
            <div
              className="text-[9px] uppercase tracking-[0.2em]"
              style={{ color: "var(--ink-muted)" }}
            >
              Recorded
            </div>
            <div className="mt-1">{artwork.date}</div>
          </div>
        </div>
      </div>

      {/* Page Navigation Controls */}
      <div className="mt-6 sm:mt-8 flex items-center justify-between gap-2.5">
        <button
          type="button"
          tabIndex={interactive ? 0 : -1}
          onClick={() => interactive && onInspect?.(artwork)}
          className="px-4 py-2.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:opacity-90 min-h-[44px] sm:min-h-0"
          style={{ background: "var(--accent)", color: "#fffaf2" }}
        >
          <span className="sm:hidden">Inspect &amp; Zoom ⊕</span>
          <span className="hidden sm:inline">Open Loupe View ⊕</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={interactive ? 0 : -1}
            onClick={() => interactive && onPrev?.()}
            className="w-11 h-11 sm:w-10 sm:h-10 rounded-full border flex items-center justify-center text-sm cursor-pointer transition hover:bg-[var(--accent-soft)]"
            style={{ borderColor: "var(--line-strong)" }}
            aria-label="Previous page"
          >
            ←
          </button>
          <button
            type="button"
            tabIndex={interactive ? 0 : -1}
            onClick={() => interactive && onNext?.()}
            className="w-11 h-11 sm:w-10 sm:h-10 rounded-full border flex items-center justify-center text-sm cursor-pointer transition hover:bg-[var(--accent-soft)]"
            style={{ borderColor: "var(--line-strong)" }}
            aria-label="Next page"
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SketchbookSpreadView({
  artworks,
  keyboardDisabled = false,
  onInspect,
  onPageFlip,
}) {
  const [index, setIndex] = useState(0);
  const [flip, setFlip] = useState(null); // { from, to, dir: 'next' | 'prev', id }
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(min-width: 1024px)").matches
      : true
  );
  const flipTimerRef = useRef(null);
  const flipSeqRef = useRef(0);
  const touchStartRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Open on the newest/first spread whenever the leading plate changes
  const firstCh = artworks[0]?.ch;
  useEffect(() => {
    clearTimeout(flipTimerRef.current);
    setFlip(null);
    setIndex(0);
  }, [firstCh]);

  useEffect(() => {
    return () => clearTimeout(flipTimerRef.current);
  }, []);

  const turnTo = useCallback(
    (rawTarget, explicitDir) => {
      const target = (rawTarget + artworks.length) % artworks.length;
      const baseIndex = flip ? flip.to : index;
      if (target === baseIndex) return;

      clearTimeout(flipTimerRef.current);
      const dir =
        explicitDir ||
        (target > baseIndex ? "next" : "prev");

      const nextFlipId = ++flipSeqRef.current;
      onPageFlip?.();

      // If flipping mid-animation, commit the previous target immediately first
      if (flip) setIndex(flip.to);

      setFlip({
        from: baseIndex,
        to: target,
        dir,
        id: nextFlipId,
      });

      flipTimerRef.current = setTimeout(
        () => {
          setIndex(target);
          setFlip(null);
        },
        isDesktop ? FLIP_DURATION_MS : 420
      );
    },
    [artworks.length, flip, index, isDesktop, onPageFlip]
  );

  const handleNext = useCallback(() => {
    const base = flip ? flip.to : index;
    turnTo(base + 1, "next");
  }, [flip, index, turnTo]);

  const handlePrev = useCallback(() => {
    const base = flip ? flip.to : index;
    turnTo(base - 1, "prev");
  }, [flip, index, turnTo]);

  useEffect(() => {
    if (keyboardDisabled) return;
    function handleKey(e) {
      if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
        return;
      }
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleNext, handlePrev, keyboardDisabled]);

  const currentIdx = flip ? flip.to : index;
  const fromArt = flip ? artworks[flip.from] : artworks[index];
  const toArt = flip ? artworks[flip.to] : artworks[index];

  // On desktop two-page spread, stationary pages coordinate with the 3D turning leaf.
  // On mobile single-column view, immediately show the target spread with a crisp tilt-slide.
  const baseLeftArt =
    flip && isDesktop
      ? flip.dir === "next"
        ? fromArt
        : toArt
      : flip
        ? toArt
        : artworks[index];
  const baseRightArt =
    flip && isDesktop
      ? flip.dir === "next"
        ? toArt
        : fromArt
      : flip
        ? toArt
        : artworks[index];

  function handleTouchStart(e) {
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  }

  function handleTouchEnd(e) {
    if (!touchStartRef.current) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Subtle interaction hint */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <p
          className="font-mono-atelier text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em]"
          style={{ color: "var(--ink-muted)" }}
        >
          <span className="lg:hidden">✦ Swipe left / right to flip pages</span>
          <span className="hidden lg:inline">
            ✦ Click page corners or use ← / → keys to flip the sketchbook
          </span>
        </p>
        <span
          className="font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
          style={{ color: "var(--accent)" }}
        >
          Spread {String(currentIdx + 1).padStart(2, "0")} /{" "}
          {String(artworks.length).padStart(2, "0")}
        </span>
      </div>

      {/* 3D Bound Two-Page Open Sketchbook */}
      <div
        className="sketchbook-stage sm:px-3"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="sketchbook-shell book-gutter border"
          style={{
            borderColor: "var(--line)",
            background: "var(--bg-card)",
          }}
        >
          {/* Stationary Two-Page Spread */}
          <div className="grid grid-cols-1 lg:grid-cols-2 lg:min-h-[600px]">
            {/* Base Left Page */}
            <div
              key={isDesktop ? "base-l" : `base-l-${flip ? flip.id : index}`}
              className={`relative ${
                flip && !isDesktop
                  ? flip.dir === "next"
                    ? "mobile-flip-next"
                    : "mobile-flip-prev"
                  : ""
              }`}
            >
              <LeftArtworkPage
                artwork={baseLeftArt}
                totalCount={artworks.length}
                onInspect={onInspect}
                roundedClass="rounded-t-2xl lg:rounded-tr-none lg:rounded-l-2xl"
              />
              {flip && isDesktop && flip.dir === "prev" && (
                <div
                  key={`shadow-l-${flip.id}`}
                  className="hidden lg:block flip-under-shadow flip-under-shadow-left"
                  aria-hidden="true"
                />
              )}
            </div>

            {/* Base Right Page */}
            <div
              key={isDesktop ? "base-r" : `base-r-${flip ? flip.id : index}`}
              className={`relative ${
                flip && !isDesktop
                  ? flip.dir === "next"
                    ? "mobile-flip-next"
                    : "mobile-flip-prev"
                  : ""
              }`}
            >
              <RightStoryPage
                artwork={baseRightArt}
                onInspect={onInspect}
                onPrev={handlePrev}
                onNext={handleNext}
                roundedClass="rounded-b-2xl lg:rounded-bl-none lg:rounded-r-2xl"
              />
              {flip && isDesktop && flip.dir === "next" && (
                <div
                  key={`shadow-r-${flip.id}`}
                  className="hidden lg:block flip-under-shadow flip-under-shadow-right"
                  aria-hidden="true"
                />
              )}
            </div>
          </div>

          {/* 3D Turning Paper Leaf (Desktop two-page spread) */}
          {flip && (
            <div
              key={`leaf-${flip.id}`}
              className={`hidden lg:block flip-leaf ${
                flip.dir === "next" ? "flip-leaf-next" : "flip-leaf-prev"
              }`}
              aria-hidden="true"
            >
              {flip.dir === "next" ? (
                <>
                  {/* Front: current right story page */}
                  <div className="flip-face flip-face-front">
                    <RightStoryPage
                      artwork={fromArt}
                      interactive={false}
                      roundedClass="rounded-r-2xl"
                    />
                  </div>
                  {/* Back: next left artwork page */}
                  <div className="flip-face flip-face-back">
                    <LeftArtworkPage
                      artwork={toArt}
                      totalCount={artworks.length}
                      roundedClass="rounded-l-2xl"
                    />
                  </div>
                </>
              ) : (
                <>
                  {/* Front: current left artwork page */}
                  <div className="flip-face flip-face-front">
                    <LeftArtworkPage
                      artwork={fromArt}
                      totalCount={artworks.length}
                      roundedClass="rounded-l-2xl"
                    />
                  </div>
                  {/* Back: previous right story page */}
                  <div className="flip-face flip-face-back">
                    <RightStoryPage
                      artwork={toArt}
                      interactive={false}
                      roundedClass="rounded-r-2xl"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Subtle Dog-Ear Curl Turn Controls on Outer Bottom Corners */}
          <button
            type="button"
            onClick={handlePrev}
            title="Flip to previous spread (←)"
            aria-label="Flip to previous spread"
            className="hidden lg:block page-dogear page-dogear-left"
          />
          <button
            type="button"
            onClick={handleNext}
            title="Flip to next spread (→)"
            aria-label="Flip to next spread"
            className="hidden lg:block page-dogear page-dogear-right"
          />
        </div>
      </div>

      {/* Thumbnail Ribbon */}
      <div className="atelier-scroll flex items-center gap-2.5 overflow-x-auto pb-2 px-1">
        {artworks.map((art, i) => {
          const active = i === currentIdx;
          return (
            <button
              key={art.ch}
              type="button"
              onClick={() => turnTo(i)}
              className="shrink-0 flex items-center gap-2 p-1.5 pr-3 rounded-xl border transition cursor-pointer"
              style={{
                background: active ? "var(--bg-card)" : "transparent",
                borderColor: active ? "var(--accent)" : "var(--line)",
                opacity: active ? 1 : 0.72,
              }}
            >
              <img
                src={resolveImageUrl(art.imageUrl)}
                alt={art.title}
                className="w-10 h-10 rounded-md object-cover bg-[#efe8da]"
              />
              <div className="text-left leading-tight">
                <div
                  className="font-mono-atelier text-[9px]"
                  style={{
                    color: active ? "var(--accent)" : "var(--ink-muted)",
                  }}
                >
                  {art.plate}
                </div>
                <div className="text-[11px] font-medium max-w-[100px] truncate">
                  {art.title}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
