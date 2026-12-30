export default function AboutAtelier({ artist, artworkCount, onJumpTo }) {
  return (
    <section
      id="about"
      className="scroll-mt-20 relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-14 sm:pt-24 pb-8 sm:pb-12"
    >
      <div
        className="print-card rounded-3xl p-5 sm:p-10 lg:p-14 overflow-hidden relative"
        style={{ background: "var(--bg-card)" }}
      >
        {/* Subtle Corner Watermark */}
        <div
          className="font-editorial font-bold text-[88px] sm:text-[180px] leading-none pointer-events-none select-none absolute -right-2 -top-3 sm:-right-4 sm:-top-6 opacity-[0.045]"
          aria-hidden="true"
        >
          {artist.monogram}
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[0.85fr_1.35fr] gap-10 lg:gap-14 items-start">
          {/* Left Identity Column */}
          <div className="space-y-5">
            <p
              className="font-mono-atelier text-[11px] uppercase tracking-[0.24em]"
              style={{ color: "var(--accent)" }}
            >
              About the Artist
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl font-semibold leading-[1.06] tracking-tight">
              {artist.name}
            </h2>
            <p
              className="font-editorial italic text-2xl"
              style={{ color: "var(--ink-muted)" }}
            >
              — softly known as {artist.shortName}
            </p>

            <div className="pt-2 flex flex-wrap gap-2">
              <span
                className="px-3 py-1 rounded-full border font-mono-atelier text-[10px] uppercase tracking-wider"
                style={{ borderColor: "var(--line-strong)" }}
              >
                {artist.location}
              </span>
              <span
                className="px-3 py-1 rounded-full border font-mono-atelier text-[10px] uppercase tracking-wider"
                style={{ borderColor: "var(--line-strong)" }}
              >
                {artworkCount} Original Plates
              </span>
            </div>

            <div className="pt-2 sm:pt-3">
              <button
                type="button"
                onClick={() => onJumpTo("commissions")}
                className="w-full sm:w-auto px-5 py-3 sm:py-2.5 rounded-full text-xs font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:opacity-90 min-h-[44px] sm:min-h-0"
                style={{ background: "var(--accent)", color: "#fffaf2" }}
              >
                Request a Commission →
              </button>
            </div>
          </div>

          {/* Right Bio & Creative Pillars */}
          <div className="space-y-8">
            <p
              className="drop-cap text-base sm:text-[17px] leading-[1.88] font-light"
              style={{ color: "var(--ink-soft)" }}
            >
              {artist.bio}
            </p>

            <div
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t"
              style={{ borderColor: "var(--line)" }}
            >
              {artist.pillars.map((pillar) => (
                <div
                  key={pillar.num}
                  className="p-4 rounded-2xl border transition hover:-translate-y-0.5"
                  style={{
                    background: "var(--bg-surface)",
                    borderColor: "var(--line)",
                  }}
                >
                  <div
                    className="font-mono-atelier text-[10px] tracking-[0.2em]"
                    style={{ color: "var(--accent)" }}
                  >
                    {pillar.num}
                  </div>
                  <h3 className="font-editorial text-xl font-semibold mt-1.5 leading-tight">
                    {pillar.title}
                  </h3>
                  <p
                    className="text-xs leading-relaxed mt-2"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
