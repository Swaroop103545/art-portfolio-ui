import { useEffect, useRef, useState } from "react";
import { resolveImageUrl } from "../utils/api.js";

function createInitialPositions(artworks) {
  return artworks.reduce((acc, art) => {
    acc[art.ch] = { ...art.scatter };
    return acc;
  }, {});
}

export default function DeskScatterView({ artworks, onInspect, onTap }) {
  const tableRef = useRef(null);
  const dragStateRef = useRef(null);

  const [positions, setPositions] = useState(() =>
    createInitialPositions(artworks)
  );
  const [topZ, setTopZ] = useState(20);
  const [draggingId, setDraggingId] = useState(null);
  const [isTidy, setIsTidy] = useState(false);

  // Sync positions whenever artworks are added/deleted via Admin
  useEffect(() => {
    setPositions((prev) => {
      const next = { ...prev };
      let changed = false;
      artworks.forEach((art, idx) => {
        if (!next[art.ch]) {
          next[art.ch] = art.scatter
            ? { ...art.scatter }
            : { x: (idx % 3) * 31 + 5, y: (Math.floor(idx / 3) % 3) * 31 + 4, rot: 0, z: idx + 1 };
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [artworks]);

  function handlePointerDown(e, art) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const table = tableRef.current;
    if (!table) return;

    const rect = table.getBoundingClientRect();
    const cur = positions[art.ch];
    const nextZ = topZ + 1;
    setTopZ(nextZ);
    setDraggingId(art.ch);
    setIsTidy(false);

    dragStateRef.current = {
      id: art.ch,
      startX: e.clientX,
      startY: e.clientY,
      origX: cur.x,
      origY: cur.y,
      rectW: rect.width,
      rectH: rect.height,
      moved: false,
      pointerId: e.pointerId,
    };

    setPositions((prev) => ({
      ...prev,
      [art.ch]: { ...prev[art.ch], z: nextZ },
    }));

    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e) {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;

    const nextX = Math.max(0, Math.min(76, drag.origX + (dx / drag.rectW) * 100));
    const nextY = Math.max(0, Math.min(74, drag.origY + (dy / drag.rectH) * 100));

    setPositions((prev) => ({
      ...prev,
      [drag.id]: { ...prev[drag.id], x: nextX, y: nextY },
    }));
  }

  function handlePointerUp(e, art) {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const wasClick = !drag.moved;
    dragStateRef.current = null;
    setDraggingId(null);

    if (wasClick) {
      onInspect(art);
    } else {
      onTap?.(320);
    }
  }

  function handleShuffle() {
    onTap?.(520);
    setIsTidy(false);
    setPositions((prev) => {
      const next = { ...prev };
      artworks.forEach((art, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const jitterX = (Math.random() - 0.5) * 10;
        const jitterY = (Math.random() - 0.5) * 8;
        const rot = (Math.random() - 0.5) * 13;
        next[art.ch] = {
          x: Math.max(1, Math.min(72, col * 32 + 3 + jitterX)),
          y: Math.max(1, Math.min(68, row * 31 + 2 + jitterY)),
          rot,
          z: idx + 1,
        };
      });
      return next;
    });
  }

  function handleTidy() {
    onTap?.(600);
    setIsTidy(true);
    setPositions((prev) => {
      const next = { ...prev };
      artworks.forEach((art, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        next[art.ch] = {
          x: col * 33.2 + 2.5,
          y: row * 32.5 + 2,
          rot: 0,
          z: idx + 1,
        };
      });
      return next;
    });
  }

  function handleResetScatter() {
    onTap?.(480);
    setIsTidy(false);
    setPositions(createInitialPositions(artworks));
  }

  return (
    <div className="space-y-4">
      {/* Table Controls Hint (Desktop) */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-3 px-1">
        <p
          className="font-mono-atelier text-[11px] uppercase tracking-[0.14em]"
          style={{ color: "var(--ink-muted)" }}
        >
          ✦ Drag any sketch to rearrange the table • Click to inspect with loupe
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTidy}
            className="px-3 py-1 rounded-full border text-[11px] font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:opacity-85"
            style={{
              borderColor: isTidy ? "var(--accent)" : "var(--line-strong)",
              color: isTidy ? "var(--accent)" : "var(--ink-soft)",
              background: isTidy ? "var(--accent-soft)" : "var(--bg-card)",
            }}
          >
            Align
          </button>
          <button
            type="button"
            onClick={handleShuffle}
            className="px-3 py-1 rounded-full border text-[11px] font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:opacity-85"
            style={{
              borderColor: "var(--line-strong)",
              color: "var(--ink-soft)",
              background: "var(--bg-card)",
            }}
          >
            Scatter
          </button>
          <button
            type="button"
            onClick={handleResetScatter}
            className="px-3 py-1 rounded-full border text-[11px] font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:opacity-85"
            style={{
              borderColor: "var(--line)",
              color: "var(--ink-muted)",
              background: "transparent",
            }}
          >
            Reset
          </button>
        </div>
      </div>

      {/* Desktop Interactive Drafting Table */}
      <div
        ref={tableRef}
        className="hidden md:block relative w-full rounded-3xl border overflow-hidden select-none"
        style={{
          height: "clamp(640px, 76vw, 900px)",
          borderColor: "var(--line)",
          background: "var(--bg-paper)",
          boxShadow: "inset 0 2px 24px rgba(0,0,0,0.06)",
        }}
      >
        {/* Subtle Drafting Ruler Ticks */}
        <div
          className="absolute top-3 left-6 right-6 flex justify-between pointer-events-none opacity-35 font-mono-atelier text-[9px]"
          style={{ color: "var(--ink-muted)" }}
          aria-hidden="true"
        >
          <span>00</span>
          <span>10</span>
          <span>20</span>
          <span>30</span>
          <span>40</span>
          <span>50</span>
          <span>60 CM</span>
        </div>

        {artworks.map((art) => {
          const pos = positions[art.ch] || art.scatter || { x: 10, y: 10, rot: 0, z: 1 };
          const isDragging = draggingId === art.ch;

          return (
            <div
              key={art.ch}
              onPointerDown={(e) => handlePointerDown(e, art)}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => handlePointerUp(e, art)}
              onPointerCancel={(e) => handlePointerUp(e, art)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onInspect(art);
                }
              }}
              aria-label={`Plate ${art.plate}: ${art.title}`}
              className={`print-card absolute w-[26%] max-w-[265px] p-2.5 pb-4 rounded-sm cursor-grab group ${
                isDragging ? "is-dragging" : ""
              }`}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                zIndex: pos.z,
                transform: `rotate(${isDragging ? 0 : pos.rot}deg) scale(${
                  isDragging ? 1.04 : 1
                })`,
                touchAction: "none",
              }}
            >
              <div className="washi-tape" aria-hidden="true" />
              <div
                className="w-full aspect-[4/4.3] overflow-hidden rounded-[2px] relative"
                style={{ background: "#f2ece1" }}
              >
                <img
                  src={resolveImageUrl(art.imageUrl)}
                  alt={`${art.title} — ${art.medium}`}
                  draggable={false}
                  className="w-full h-full object-contain p-1 transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span
                  className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-mono-atelier uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{
                    background: "rgba(27,24,21,0.82)",
                    color: "#fffaf2",
                  }}
                >
                  Inspect ⊕
                </span>
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-2 px-0.5">
                <h3 className="font-editorial font-semibold text-[16px] leading-tight truncate">
                  {art.title}
                </h3>
                <span
                  className="font-mono-atelier text-[10px] shrink-0"
                  style={{ color: "var(--accent)" }}
                >
                  No.{art.plate}
                </span>
              </div>
              <div
                className="mt-0.5 px-0.5 flex items-center justify-between text-[10px] font-mono-atelier"
                style={{ color: "var(--ink-muted)" }}
              >
                <span className="truncate">{art.category}</span>
                <span>{art.date}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile Touch-Friendly Card Fan Grid */}
      <div className="md:hidden space-y-3">
        <p
          className="font-mono-atelier text-[10px] uppercase tracking-[0.14em] px-0.5 text-center"
          style={{ color: "var(--ink-muted)" }}
        >
          ✦ Tap any sketch to inspect &amp; zoom
        </p>
        <div className="grid grid-cols-2 gap-3 px-0.5">
          {artworks.map((art, i) => (
            <button
              key={art.ch}
              type="button"
              onClick={() => onInspect(art)}
              className="print-card p-2 pb-2.5 rounded-sm text-left cursor-pointer active:scale-[0.98]"
              style={{ transform: `rotate(${i % 2 === 0 ? -0.9 : 0.9}deg)` }}
            >
              <div
                className="w-full aspect-square overflow-hidden rounded-[2px]"
                style={{ background: "#f2ece1" }}
              >
                <img
                  src={resolveImageUrl(art.imageUrl)}
                  alt={art.title}
                  className="w-full h-full object-contain p-1"
                />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-1">
                <span className="font-editorial font-semibold text-[15px] leading-tight truncate">
                  {art.title}
                </span>
                <span
                  className="font-mono-atelier text-[9px] shrink-0"
                  style={{ color: "var(--accent)" }}
                >
                  {art.plate}
                </span>
              </div>
              <div
                className="text-[9px] font-mono-atelier truncate mt-0.5"
                style={{ color: "var(--ink-muted)" }}
              >
                {art.category}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
