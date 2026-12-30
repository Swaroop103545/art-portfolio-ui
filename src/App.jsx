import { useCallback, useEffect, useState } from "react";
import AboutAtelier from "./components/AboutAtelier.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
import ArtworkLightbox from "./components/ArtworkLightbox.jsx";
import CommissionStudio from "./components/CommissionStudio.jsx";
import DeskScatterView from "./components/DeskScatterView.jsx";
import GalleryGridView from "./components/GalleryGridView.jsx";
import SketchbookSpreadView from "./components/SketchbookSpreadView.jsx";
import StudioFooter from "./components/StudioFooter.jsx";
import StudioHeader from "./components/StudioHeader.jsx";
import { ARTIST, ARTWORKS, LIGHTING_THEMES } from "./data/portfolio.js";
import { fetchPublicArtworks } from "./utils/api.js";
import { playPaperFlip, playSoftTap } from "./utils/audio.js";

const VIEW_MODES = [
  { id: "desk", label: "Drafting Table", shortLabel: "Table", icon: "◫" },
  { id: "gallery", label: "Exhibition Grid", shortLabel: "Grid", icon: "⊞" },
  { id: "sketchbook", label: "Open Sketchbook", shortLabel: "Book", icon: "◰" },
];

export default function App() {
  const [theme, setTheme] = useState("daylight");
  const [viewMode, setViewMode] = useState("desk");
  const [isMuted, setIsMuted] = useState(false);
  const [inspectedArtwork, setInspectedArtwork] = useState(null);
  const [artworks, setArtworks] = useState(ARTWORKS);
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => window.location.pathname.replace(/\/+$/, "") === "/admin"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    function handlePopState() {
      setIsAdminRoute(
        window.location.pathname.replace(/\/+$/, "") === "/admin"
      );
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    let active = true;
    fetchPublicArtworks()
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setArtworks(list);
        }
      })
      .catch(() => {
        // Fallback silently to bundled static ARTWORKS if neither API nor artworks.json is reachable
      });
    return () => {
      active = false;
    };
  }, []);

  const navigateTo = useCallback((path) => {
    window.history.pushState({}, "", path);
    setIsAdminRoute(path.replace(/\/+$/, "") === "/admin");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleTap = useCallback(
    (pitch) => playSoftTap(isMuted, pitch),
    [isMuted]
  );

  const handlePageFlip = useCallback(() => playPaperFlip(isMuted), [isMuted]);

  const handleCycleTheme = useCallback(() => {
    setTheme((prev) => {
      const idx = LIGHTING_THEMES.findIndex((t) => t.id === prev);
      const next = LIGHTING_THEMES[(idx + 1) % LIGHTING_THEMES.length].id;
      return next;
    });
    playSoftTap(isMuted, 540);
  }, [isMuted]);

  const handleJumpTo = useCallback(
    (id) => {
      playSoftTap(isMuted, 440);
      if (id === "top") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    },
    [isMuted]
  );

  const handleInspect = useCallback(
    (artwork) => {
      playPaperFlip(isMuted);
      setInspectedArtwork(artwork);
    },
    [isMuted]
  );

  const handleSwitchView = useCallback(
    (modeId) => {
      setViewMode(modeId);
      playPaperFlip(isMuted);
    },
    [isMuted]
  );

  if (isAdminRoute) {
    return (
      <AdminPanel
        artist={ARTIST}
        onBackToGallery={() => navigateTo("/")}
        onArtworksChanged={(list) => setArtworks(list)}
      />
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col">
      {/* Archival paper studio backdrop & subtle cotton grain */}
      <div className="atelier-backdrop" aria-hidden="true" />
      <div className="atelier-grain" aria-hidden="true" />

      {/* Floating translucent header */}
      <StudioHeader
        artist={ARTIST}
        theme={theme}
        onCycleTheme={handleCycleTheme}
        onJumpTo={handleJumpTo}
      />

      <main className="relative z-10 flex-1">
        {/* Editorial Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-16 pb-8 sm:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-6 sm:gap-8 items-end">
            <div className="space-y-3.5 sm:space-y-4">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full border font-mono-atelier text-[10px] uppercase tracking-[0.18em] sm:tracking-[0.22em] max-w-full"
                style={{
                  borderColor: "var(--line-strong)",
                  background: "var(--bg-card)",
                  color: "var(--accent)",
                }}
              >
                <span className="shrink-0">●</span>
                <span className="truncate">{ARTIST.location} • Graphite Portfolio</span>
              </div>

              <h1 className="font-editorial text-[2.65rem] sm:text-6xl lg:text-[74px] font-semibold leading-[0.98] tracking-tight">
                Where quiet lines
                <br />
                <span className="italic font-medium" style={{ color: "var(--accent)" }}>
                  become living memory.
                </span>
              </h1>
            </div>

            <div className="space-y-4 sm:space-y-5 lg:pb-2">
              <p
                className="text-sm sm:text-[15px] leading-relaxed max-w-md"
                style={{ color: "var(--ink-soft)" }}
              >
                Step inside <strong>{ARTIST.name}</strong>’s studio table—drag
                original pencil studies across the drafting sheet, flip through
                the open sketchbook, or examine every graphite stroke beneath a
                magnifying loupe.
              </p>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => artworks[0] && handleInspect(artworks[0])}
                  className="px-4 sm:px-5 py-3 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:opacity-90 text-center whitespace-nowrap"
                  style={{ background: "var(--accent)", color: "#fffaf2" }}
                >
                  Open Plate 01 ⊕
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchView("sketchbook")}
                  className="px-4 sm:px-5 py-3 sm:py-2.5 rounded-full border text-[11px] sm:text-xs font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:bg-[var(--accent-soft)] text-center whitespace-nowrap"
                  style={{
                    borderColor: "var(--line-strong)",
                    background: "var(--bg-card)",
                  }}
                >
                  Read Sketchbook
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Collection Studio */}
        <section
          id="collection"
          className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 pb-8 space-y-5 sm:space-y-6"
        >
          {/* 3-Mode Interactive View Switcher */}
          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-3.5 sm:pb-4 border-b"
            style={{ borderColor: "var(--line)" }}
          >
            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5">
              {VIEW_MODES.map((mode) => {
                const active = viewMode === mode.id;
                if (isAdminRoute) {
    return (
      <AdminPanel
        artist={ARTIST}
        onBackToGallery={() => navigateTo("/")}
        onArtworksChanged={(list) => setArtworks(list)}
      />
    );
  }

  return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handleSwitchView(mode.id)}
                    className="justify-center px-2.5 sm:px-4 py-2.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-mono-atelier uppercase tracking-wider border flex items-center gap-1.5 sm:gap-2 transition cursor-pointer whitespace-nowrap min-h-[40px]"
                    style={{
                      background: active ? "var(--ink)" : "var(--bg-card)",
                      color: active ? "var(--bg-base)" : "var(--ink-soft)",
                      borderColor: active ? "var(--ink)" : "var(--line)",
                    }}
                  >
                    <span className="text-sm leading-none">{mode.icon}</span>
                    <span className="sm:hidden">{mode.shortLabel}</span>
                    <span className="hidden sm:inline">{mode.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              className="font-mono-atelier text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-center sm:text-right"
              style={{ color: "var(--ink-muted)" }}
            >
              Archive • 01 — {String(artworks.length).padStart(2, "0")}
            </div>
          </div>

          {/* Active Interactive View */}
          <div key={viewMode} className="page-turn-enter">
            {viewMode === "desk" ? (
              <DeskScatterView
                artworks={artworks}
                onInspect={handleInspect}
                onTap={handleTap}
              />
            ) : viewMode === "gallery" ? (
              <GalleryGridView
                artworks={artworks}
                onInspect={handleInspect}
                onTap={handleTap}
              />
            ) : (
              <SketchbookSpreadView
                artworks={artworks}
                keyboardDisabled={Boolean(inspectedArtwork)}
                onInspect={handleInspect}
                onPageFlip={handlePageFlip}
              />
            )}
          </div>
        </section>

        {/* Artist Story Spread */}
        <AboutAtelier
          artist={ARTIST}
          artworkCount={artworks.length}
          onJumpTo={handleJumpTo}
        />

        {/* Interactive Commission Studio */}
        <CommissionStudio artist={ARTIST} onTap={handleTap} />
      </main>

      <StudioFooter
        artist={ARTIST}
        artworkCount={artworks.length}
        onOpenAdmin={() => navigateTo("/admin")}
      />

      {/* Full-Screen Brass Magnifying Loupe Lightbox */}
      <ArtworkLightbox
        artworks={artworks}
        artwork={inspectedArtwork}
        onClose={() => {
          playSoftTap(isMuted, 360);
          setInspectedArtwork(null);
        }}
        onSelect={setInspectedArtwork}
        onTap={handleTap}
      />
    </div>
  );
}
