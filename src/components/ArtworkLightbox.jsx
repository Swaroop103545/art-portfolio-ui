import { useEffect, useRef, useState } from "react";
import { PAPER_FILTERS } from "../data/portfolio.js";
import { resolveImageUrl } from "../utils/api.js";

const LOUPE_SIZE = 180;
const ZOOM = 2.45;

export default function ArtworkLightbox({
  artworks,
  artwork,
  onClose,
  onSelect,
  onTap,
}) {
  const [filterId, setFilterId] = useState("natural");
  const [loupeEnabled, setLoupeEnabled] = useState(true);
  const [mobileZoomed, setMobileZoomed] = useState(false);
  const [loupe, setLoupe] = useState({
    active: false,
    x: 0,
    y: 0,
    bgX: 0,
    bgY: 0,
    bgW: 0,
    bgH: 0,
  });

  const stageRef = useRef(null);
  const imgRef = useRef(null);
  const touchStartRef = useRef(null);

  const currentIdx = artwork
    ? artworks.findIndex((a) => a.ch === artwork.ch)
    : -1;
  const activeFilter =
    PAPER_FILTERS.find((f) => f.id === filterId) || PAPER_FILTERS[0];

  useEffect(() => {
    setMobileZoomed(false);
    setLoupe((prev) => ({ ...prev, active: false }));
  }, [artwork?.ch]);

  useEffect(() => {
    if (!artwork) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKey(e) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") {
        onTap?.(500);
        onSelect(artworks[(currentIdx + 1) % artworks.length]);
      } else if (e.key === "ArrowLeft") {
        onTap?.(420);
        onSelect(
          artworks[(currentIdx - 1 + artworks.length) % artworks.length]
        );
      } else if (e.key.toLowerCase() === "z") {
        setLoupeEnabled((v) => !v);
        onTap?.(560);
      }
    }

    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [artwork, artworks, currentIdx, onClose, onSelect, onTap]);

  if (!artwork) return null;

  const imgSrc = resolveImageUrl(artwork.imageUrl);

  function handlePointerMove(e) {
    if (!loupeEnabled || !imgRef.current || !stageRef.current) return;
    const imgEl = imgRef.current;
    const stageRect = stageRef.current.getBoundingClientRect();
    const imgRect = imgEl.getBoundingClientRect();

    const relX = e.clientX - imgRect.left;
    const relY = e.clientY - imgRect.top;

    // Fit object-contain box inside imgRect
    const natW = imgEl.naturalWidth || 1;
    const natH = imgEl.naturalHeight || 1;
    const natRatio = natW / natH;
    const boxRatio = imgRect.width / imgRect.height;

    let renderW = imgRect.width;
    let renderH = imgRect.height;
    let offsetX = 0;
    let offsetY = 0;

    if (natRatio > boxRatio) {
      renderH = imgRect.width / natRatio;
      offsetY = (imgRect.height - renderH) / 2;
    } else {
      renderW = imgRect.height * natRatio;
      offsetX = (imgRect.width - renderW) / 2;
    }

    const px = relX - offsetX;
    const py = relY - offsetY;

    if (px < 0 || py < 0 || px > renderW || py > renderH) {
      setLoupe((prev) => (prev.active ? { ...prev, active: false } : prev));
      return;
    }

    setLoupe({
      active: true,
      x: e.clientX - stageRect.left,
      y: e.clientY - stageRect.top,
      bgW: renderW * ZOOM,
      bgH: renderH * ZOOM,
      bgX: LOUPE_SIZE / 2 - px * ZOOM,
      bgY: LOUPE_SIZE / 2 - py * ZOOM,
    });
  }

  function step(dir) {
    onTap?.(dir > 0 ? 500 : 420);
    setLoupe((prev) => ({ ...prev, active: false }));
    setMobileZoomed(false);
    onSelect(
      artworks[(currentIdx + dir + artworks.length) % artworks.length]
    );
  }

  function handleTouchStart(e) {
    if (mobileZoomed) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  }

  function handleTouchEnd(e) {
    if (mobileZoomed || !touchStartRef.current) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      step(dx < 0 ? 1 : -1);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-5 lg:p-8"
      style={{
        background: "rgba(14, 12, 10, 0.88)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
      }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Inspecting ${artwork.title}`}
    >
      <div
        className="atelier-scroll relative w-full max-w-6xl max-h-[94dvh] sm:max-h-[92dvh] rounded-t-3xl sm:rounded-3xl overflow-y-auto lg:overflow-hidden flex flex-col lg:grid lg:grid-cols-[1.35fr_0.9fr] border shadow-2xl"
        style={{
          background: "var(--bg-card)",
          borderColor: "var(--line-strong)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile/tablet floating close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspection view"
          className="lg:hidden fixed top-3.5 right-3.5 z-[60] w-10 h-10 rounded-full border flex items-center justify-center text-sm shadow-lg cursor-pointer"
          style={{
            background: "rgba(27,24,21,0.88)",
            color: "#fffaf2",
            borderColor: "rgba(255,250,242,0.3)",
          }}
        >
          ✕
        </button>

        {/* LEFT: Interactive Loupe / Touch Zoom Stage */}
        <div
          ref={stageRef}
          onMouseMove={handlePointerMove}
          onMouseLeave={() => setLoupe((prev) => ({ ...prev, active: false }))}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={`relative flex items-center justify-center p-4 sm:p-6 min-h-[280px] sm:min-h-[380px] lg:min-h-[600px] shrink-0 overflow-auto lg:overflow-hidden select-none ${
            loupeEnabled ? "lg:cursor-none" : "cursor-default"
          }`}
          style={{ background: "#ede6d8" }}
        >
          <img
            ref={imgRef}
            src={imgSrc}
            alt={`${artwork.title} — ${artwork.medium}`}
            draggable={false}
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileZoomed((z) => !z);
                onTap?.(500);
              }
            }}
            className={`w-full h-full object-contain transition-all duration-300 ${
              mobileZoomed
                ? "max-h-none scale-[1.85] origin-center cursor-zoom-out"
                : "max-h-[48dvh] sm:max-h-[54dvh] lg:max-h-[78dvh] cursor-zoom-in lg:cursor-inherit"
            }`}
            style={{ filter: activeFilter.css }}
          />

          {/* Brass-Rimmed Magnifying Loupe (Desktop Pointer) */}
          {loupeEnabled && loupe.active && (
            <div
              className="loupe-ring pointer-events-none hidden lg:block absolute rounded-full overflow-hidden"
              style={{
                width: `${LOUPE_SIZE}px`,
                height: `${LOUPE_SIZE}px`,
                left: `${loupe.x - LOUPE_SIZE / 2}px`,
                top: `${loupe.y - LOUPE_SIZE / 2}px`,
                backgroundImage: `url("${imgSrc}")`,
                backgroundRepeat: "no-repeat",
                backgroundColor:
                  filterId === "negative" ? "#111110" : "#f2ece1",
                backgroundSize: `${loupe.bgW}px ${loupe.bgH}px`,
                backgroundPosition: `${loupe.bgX}px ${loupe.bgY}px`,
                filter: activeFilter.css,
              }}
            />
          )}

          {/* Loupe / Zoom Toggle Chip */}
          <div className="absolute top-3.5 left-3.5 flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                setLoupeEnabled((v) => !v);
                onTap?.(560);
              }}
              className="hidden lg:inline-flex px-3 py-1 rounded-full text-[10px] font-mono-atelier uppercase tracking-wider border transition cursor-pointer"
              style={{
                background: loupeEnabled
                  ? "rgba(27,24,21,0.88)"
                  : "rgba(255,252,245,0.88)",
                color: loupeEnabled ? "#f5e3ba" : "#2c2620",
                borderColor: loupeEnabled
                  ? "rgba(201,157,78,0.65)"
                  : "rgba(27,24,21,0.2)",
              }}
            >
              {loupeEnabled ? "⊕ Loupe ON (Z)" : "⊕ Loupe OFF (Z)"}
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileZoomed((z) => !z);
                onTap?.(500);
              }}
              className="lg:hidden inline-flex px-3 py-1.5 rounded-full text-[10px] font-mono-atelier uppercase tracking-wider border transition cursor-pointer"
              style={{
                background: mobileZoomed
                  ? "rgba(27,24,21,0.88)"
                  : "rgba(255,252,245,0.92)",
                color: mobileZoomed ? "#f5e3ba" : "#2c2620",
                borderColor: mobileZoomed
                  ? "rgba(201,157,78,0.65)"
                  : "rgba(27,24,21,0.2)",
              }}
            >
              {mobileZoomed ? "− Reset Zoom" : "+ Tap to Zoom"}
            </button>
          </div>
        </div>

        {/* RIGHT: Editorial Monograph Panel */}
        <div
          className="atelier-scroll lg:overflow-y-auto p-5 sm:p-7 lg:p-8 flex flex-col justify-between gap-5 lg:gap-6 border-t lg:border-t-0 lg:border-l"
          style={{
            background: "var(--bg-card)",
            borderColor: "var(--line)",
            color: "var(--ink)",
          }}
        >
          <div className="space-y-4 sm:space-y-5">
            {/* Top Bar */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="px-2.5 py-1 rounded-full font-mono-atelier text-[10px] uppercase tracking-[0.18em] font-bold"
                  style={{
                    background: "var(--accent)",
                    color: "#fffaf2",
                  }}
                >
                  Plate {artwork.plate} /{" "}
                  {String(artworks.length).padStart(2, "0")}
                </span>
                <span
                  className="px-2.5 py-1 rounded-full font-mono-atelier text-[10px] uppercase tracking-[0.15em]"
                  style={{
                    background: "var(--accent-soft)",
                    color: "var(--accent)",
                  }}
                >
                  {artwork.category}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close inspection view"
                className="hidden lg:flex w-8 h-8 rounded-full border items-center justify-center text-sm shrink-0 cursor-pointer transition hover:bg-[var(--accent-soft)]"
                style={{ borderColor: "var(--line-strong)" }}
              >
                ✕
              </button>
            </div>

            {/* Title & Medium */}
            <div>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold leading-[1.08] tracking-tight">
                {artwork.title}
              </h2>
              <p
                className="font-mono-atelier text-[11px] mt-1.5 sm:mt-2"
                style={{ color: "var(--ink-muted)" }}
              >
                {artwork.medium} • {artwork.date}
              </p>
            </div>

            <div className="h-px" style={{ background: "var(--line)" }} />

            {/* Story */}
            <p
              className="text-sm sm:text-[15px] leading-[1.78] sm:leading-[1.82]"
              style={{ color: "var(--ink-soft)" }}
            >
              {artwork.story}
            </p>

            {/* Live Paper / Graphite Tone Switcher */}
            <div className="pt-1">
              <div
                className="font-mono-atelier text-[10px] uppercase tracking-[0.2em] mb-2"
                style={{ color: "var(--ink-muted)" }}
              >
                Study Filter
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PAPER_FILTERS.map((f) => {
                  const active = f.id === filterId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setFilterId(f.id);
                        onTap?.(480);
                      }}
                      className="px-3 py-2.5 sm:py-2 rounded-xl border text-[11px] font-mono-atelier text-left transition cursor-pointer min-h-[42px] sm:min-h-0"
                      style={{
                        background: active
                          ? "var(--accent-soft)"
                          : "var(--bg-surface)",
                        borderColor: active ? "var(--accent)" : "var(--line)",
                        color: active ? "var(--accent)" : "var(--ink-soft)",
                      }}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Prev / Next Controls */}
          <div
            className="pt-4 border-t flex items-center justify-between gap-3"
            style={{ borderColor: "var(--line)" }}
          >
            <button
              type="button"
              onClick={() => step(-1)}
              className="flex-1 sm:flex-none px-4 py-2.5 sm:py-2 rounded-full border text-xs font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:bg-[var(--accent-soft)] min-h-[44px] sm:min-h-0"
              style={{ borderColor: "var(--line-strong)" }}
            >
              ← Prev
            </button>
            <span
              className="font-mono-atelier text-[10px] uppercase tracking-[0.16em] hidden sm:inline"
              style={{ color: "var(--ink-muted)" }}
            >
              Keys: ← / → • Z • Esc
            </span>
            <button
              type="button"
              onClick={() => step(1)}
              className="flex-1 sm:flex-none px-4 py-2.5 sm:py-2 rounded-full border text-xs font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:bg-[var(--accent-soft)] min-h-[44px] sm:min-h-0"
              style={{ borderColor: "var(--line-strong)" }}
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
