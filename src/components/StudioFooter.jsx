export default function StudioFooter({ artist, artworkCount, onOpenAdmin }) {
  return (
    <footer
      className="relative z-10 border-t py-7 sm:py-8 px-4 sm:px-6"
      style={{
        borderColor: "var(--line)",
        paddingBottom: "calc(1.75rem + env(safe-area-inset-bottom))",
      }}
    >
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        <div>
          <span className="font-editorial text-xl font-semibold">
            {artist.name}
          </span>
          <span className="mx-2 opacity-40" aria-hidden="true">
            •
          </span>
          <span
            className="font-mono-atelier text-[11px]"
            style={{ color: "var(--ink-muted)" }}
          >
            The Graphite Atelier
          </span>
        </div>
        <div
          className="flex flex-wrap items-center justify-center gap-3 font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
          style={{ color: "var(--ink-muted)" }}
        >
          <span>
            {artworkCount} Original Pencil Plates • {artist.location}
          </span>
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="underline underline-offset-4 hover:text-[var(--accent)] transition cursor-pointer"
            >
              Studio Admin
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
