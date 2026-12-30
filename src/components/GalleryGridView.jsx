import { useMemo, useState } from "react";
import { resolveImageUrl } from "../utils/api.js";

function TiltGalleryCard({ artwork, onInspect }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  function handleMouseMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -py * 7, y: px * 7 });
  }

  function handleMouseLeave() {
    setTilt({ x: 0, y: 0 });
  }

  return (
    <button
      type="button"
      onClick={() => onInspect(artwork)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="print-card group rounded-xl p-3 sm:p-3.5 text-left flex flex-col cursor-pointer"
      style={{
        transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
      }}
    >
      <div
        className="relative w-full aspect-[4/4.3] rounded-lg overflow-hidden"
        style={{ background: "#f2ece1" }}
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

        <div
          className="absolute inset-x-0 bottom-0 p-3 flex items-end justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background:
              "linear-gradient(to top, rgba(24,20,16,0.72), transparent)",
          }}
        >
          <span className="font-mono-atelier text-[10px] uppercase tracking-[0.16em] text-amber-100">
            Open with Loupe
          </span>
          <span className="text-white text-sm leading-none">↗</span>
        </div>
      </div>

      <div className="mt-3.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className="font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
            style={{ color: "var(--accent)" }}
          >
            Plate {artwork.plate} • {artwork.category}
          </p>
          <h3 className="font-editorial text-xl font-semibold leading-snug mt-0.5 truncate">
            {artwork.title}
          </h3>
        </div>
        <span
          className="font-mono-atelier text-[10px] shrink-0 pt-1"
          style={{ color: "var(--ink-muted)" }}
        >
          {artwork.date}
        </span>
      </div>

      <p
        className="text-xs sm:text-[13px] leading-relaxed mt-2 line-clamp-2"
        style={{ color: "var(--ink-soft)" }}
      >
        {artwork.story}
      </p>
    </button>
  );
}

export default function GalleryGridView({ artworks, onInspect, onTap }) {
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(artworks.map((a) => a.category)))],
    [artworks]
  );

  const filtered =
    selectedCategory === "All"
      ? artworks
      : artworks.filter((a) => a.category === selectedCategory);

  return (
    <div className="space-y-6">
      {/* Category Filter Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-0.5 sm:pb-0">
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSelectedCategory(category);
                  onTap?.(active ? 320 : 520);
                }}
                className="shrink-0 whitespace-nowrap px-3.5 py-2 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-mono-atelier uppercase tracking-wider border transition cursor-pointer min-h-[38px] sm:min-h-0"
                style={{
                  background: active ? "var(--accent)" : "var(--bg-card)",
                  color: active ? "#fffaf2" : "var(--ink-soft)",
                  borderColor: active ? "var(--accent)" : "var(--line)",
                }}
              >
                {category}
              </button>
            );
          })}
        </div>
        <span
          className="font-mono-atelier text-[10px] sm:text-[11px] uppercase tracking-[0.15em] shrink-0"
          style={{ color: "var(--ink-muted)" }}
        >
          {filtered.length} {filtered.length === 1 ? "Plate" : "Plates"}
        </span>
      </div>

      {/* Exhibition Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {filtered.map((artwork) => (
          <TiltGalleryCard
            key={artwork.ch}
            artwork={artwork}
            onInspect={onInspect}
          />
        ))}
      </div>
    </div>
  );
}
