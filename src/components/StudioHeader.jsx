import { LIGHTING_THEMES } from "../data/portfolio.js";

export default function StudioHeader({
  artist,
  theme,
  onCycleTheme,
  onJumpTo,
}) {
  const currentTheme =
    LIGHTING_THEMES.find((t) => t.id === theme) || LIGHTING_THEMES[0];

  return (
    <header className="sticky top-2 sm:top-3 z-40 px-2.5 sm:px-6 max-w-6xl mx-auto w-full">
      <div className="atelier-header rounded-full px-2.5 sm:px-5 py-2 sm:py-2.5 flex items-center justify-between gap-1.5 sm:gap-2">
        {/* Monogram / Brand */}
        <button
          type="button"
          onClick={() => onJumpTo("top")}
          className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0 min-h-[36px]"
          aria-label="Scroll to top"
        >
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center font-editorial font-bold text-sm tracking-wide shrink-0 transition-transform group-hover:scale-105"
            style={{
              background: "var(--accent)",
              color: "#fffaf2",
            }}
          >
            {artist.shortName[0]}
          </span>
          <div className="hidden sm:block leading-tight">
            <div className="font-display font-semibold text-sm tracking-tight">
              The Graphite Atelier
            </div>
            <div
              className="font-mono-atelier text-[9px] uppercase tracking-[0.2em]"
              style={{ color: "var(--ink-muted)" }}
            >
              {artist.name}
            </div>
          </div>
        </button>

        {/* Center Nav Links */}
        <nav
          className="flex items-center gap-0.5 sm:gap-1 min-w-0"
          aria-label="Primary navigation"
        >
          {[
            { id: "collection", label: "Work", fullLabel: "Collection" },
            { id: "about", label: "Artist", fullLabel: "Artist" },
            { id: "commissions", label: "Inquire", fullLabel: "Commissions" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onJumpTo(item.id)}
              className="px-2.5 sm:px-3.5 py-2 sm:py-1.5 rounded-full text-[12px] sm:text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer hover:bg-[var(--accent-soft)] min-h-[36px]"
              style={{ color: "var(--ink-soft)" }}
            >
              <span className="sm:hidden">{item.label}</span>
              <span className="hidden sm:inline">{item.fullLabel}</span>
            </button>
          ))}
        </nav>

        {/* Right Control: Lighting Theme */}
        <button
          type="button"
          onClick={onCycleTheme}
          title={`Studio lighting: ${currentTheme.label} (click to switch)`}
          aria-label={`Studio lighting: ${currentTheme.label}`}
          className="flex items-center justify-center gap-1.5 w-9 h-9 md:w-auto md:px-3 rounded-full border text-[11px] font-mono-atelier transition cursor-pointer hover:opacity-90 shrink-0"
          style={{
            borderColor: "var(--line-strong)",
            color: "var(--ink-soft)",
            background: "var(--bg-card)",
          }}
        >
          <span className="text-sm leading-none">{currentTheme.icon}</span>
          <span className="hidden md:inline">{currentTheme.label}</span>
        </button>
      </div>
    </header>
  );
}
