import { useState } from "react";
import { COMMISSION_OPTIONS } from "../data/portfolio.js";

export default function CommissionStudio({ artist, onTap }) {
  const [selectedStyle, setSelectedStyle] = useState(
    COMMISSION_OPTIONS.styles[0]
  );
  const [selectedSize, setSelectedSize] = useState(
    COMMISSION_OPTIONS.sizes[1].id
  );
  const [selectedFinish, setSelectedFinish] = useState(
    COMMISSION_OPTIONS.finishes[1]
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [receipt, setReceipt] = useState(null);

  const recipients = artist.recipientEmails?.length
    ? artist.recipientEmails
    : [artist.email];
  const primaryEmail = recipients[0];
  const ccEmails = recipients.slice(1).join(",");

  function buildMailtoHref(brief) {
    const subject = `New Studio Brief (${brief.ref}) — ${brief.style} (${brief.size})`;
    const body = [
      `Reference: ${brief.ref}`,
      `Name: ${brief.name}`,
      `Email: ${brief.email}`,
      `Subject Style: ${brief.style}`,
      `Sheet Size: ${brief.size}`,
      `Presentation: ${brief.finish}`,
      "",
      "Message:",
      brief.note,
    ].join("\n");

    return `mailto:${recipients.join(",")}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  }

  function handleCopyEmail() {
    navigator.clipboard?.writeText(artist.email).catch(() => {});
    setCopied(true);
    onTap?.(620);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (sending) return;

    const brief = {
      ref: `ATELIER-${String(Math.floor(1000 + Math.random() * 9000))}`,
      name: name.trim(),
      email: email.trim(),
      note: note.trim(),
      style: selectedStyle,
      size: selectedSize,
      finish: selectedFinish,
    };

    setSending(true);
    setError(null);
    onTap?.(560);

    try {
      const response = await fetch(
        `https://formsubmit.co/ajax/${encodeURIComponent(primaryEmail)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            _subject: `New Studio Brief (${brief.ref}) — ${brief.style} (${brief.size})`,
            _cc: ccEmails,
            _replyto: brief.email,
            _template: "table",
            _captcha: "false",
            Reference: brief.ref,
            Name: brief.name,
            Email: brief.email,
            Subject_Style: brief.style,
            Sheet_Size: brief.size,
            Presentation: brief.finish,
            Message: brief.note,
          }),
        }
      );

      const data = await response.json().catch(() => null);
      const isSuccess =
        response.ok && data && String(data.success).toLowerCase() !== "false";

      if (!isSuccess) {
        setError({
          message:
            data?.message ||
            "Could not send automatically right now. You can send it directly via your email app below.",
          mailtoHref: buildMailtoHref(brief),
        });
        return;
      }

      onTap?.(680);
      setReceipt({ ...brief, recipients });
      setName("");
      setEmail("");
      setNote("");
    } catch {
      setError({
        message:
          "Network issue while sending the brief. You can still send it to both email addresses using your email app below.",
        mailtoHref: buildMailtoHref(brief),
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      id="commissions"
      className="scroll-mt-20 relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-12 pb-16 sm:pb-20"
    >
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p
            className="font-mono-atelier text-[11px] uppercase tracking-[0.24em]"
            style={{ color: "var(--accent)" }}
          >
            Commission Desk
          </p>
          <h2 className="font-editorial text-[2.25rem] sm:text-5xl font-semibold tracking-tight leading-tight mt-1">
            Bring a Memory to Paper
          </h2>
        </div>

        <button
          type="button"
          onClick={handleCopyEmail}
          className="w-full sm:w-auto text-center px-4 py-2.5 sm:py-2 rounded-full border text-[11px] sm:text-xs font-mono-atelier transition cursor-pointer hover:bg-[var(--accent-soft)] break-all sm:break-normal min-h-[42px] sm:min-h-0"
          style={{
            borderColor: "var(--line-strong)",
            color: "var(--ink-soft)",
            background: "var(--bg-card)",
          }}
        >
          {copied ? "✓ Email Copied" : `Copy: ${artist.email}`}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.15fr] gap-5 sm:gap-6">
        {/* LEFT: Interactive Brief Configurator */}
        <div
          className="print-card rounded-3xl p-5 sm:p-8 space-y-5 sm:space-y-6"
          style={{ background: "var(--bg-paper)" }}
        >
          <div>
            <div
              className="font-mono-atelier text-[10px] uppercase tracking-[0.2em] mb-2.5"
              style={{ color: "var(--ink-muted)" }}
            >
              1. Subject Style
            </div>
            <div className="flex flex-wrap gap-2">
              {COMMISSION_OPTIONS.styles.map((style) => {
                const active = selectedStyle === style;
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => {
                      setSelectedStyle(style);
                      onTap?.(440);
                    }}
                    className="px-3.5 py-2 rounded-full border text-xs font-medium transition cursor-pointer"
                    style={{
                      background: active ? "var(--accent)" : "var(--bg-card)",
                      color: active ? "#fffaf2" : "var(--ink-soft)",
                      borderColor: active ? "var(--accent)" : "var(--line)",
                    }}
                  >
                    {style}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div
              className="font-mono-atelier text-[10px] uppercase tracking-[0.2em] mb-2.5"
              style={{ color: "var(--ink-muted)" }}
            >
              2. Sheet Size
            </div>
            <div className="grid grid-cols-3 gap-2">
              {COMMISSION_OPTIONS.sizes.map((size) => {
                const active = selectedSize === size.id;
                return (
                  <button
                    key={size.id}
                    type="button"
                    onClick={() => {
                      setSelectedSize(size.id);
                      onTap?.(500);
                    }}
                    className="p-2.5 sm:p-3 rounded-2xl border text-center transition cursor-pointer min-h-[60px]"
                    style={{
                      background: active ? "var(--bg-card)" : "transparent",
                      borderColor: active ? "var(--accent)" : "var(--line)",
                    }}
                  >
                    <div className="font-editorial text-xl sm:text-2xl font-semibold leading-none">
                      {size.id}
                    </div>
                    <div
                      className="font-mono-atelier text-[9px] mt-1 leading-tight"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      {size.label.split("(")[1]?.replace(")", "")}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div
              className="font-mono-atelier text-[10px] uppercase tracking-[0.2em] mb-2.5"
              style={{ color: "var(--ink-muted)" }}
            >
              3. Presentation
            </div>
            <div className="flex flex-wrap gap-2">
              {COMMISSION_OPTIONS.finishes.map((finish) => {
                const active = selectedFinish === finish;
                return (
                  <button
                    key={finish}
                    type="button"
                    onClick={() => {
                      setSelectedFinish(finish);
                      onTap?.(460);
                    }}
                    className="px-3.5 py-2 rounded-full border text-xs font-medium transition cursor-pointer"
                    style={{
                      background: active ? "var(--accent)" : "var(--bg-card)",
                      color: active ? "#fffaf2" : "var(--ink-soft)",
                      borderColor: active ? "var(--accent)" : "var(--line)",
                    }}
                  >
                    {finish}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Summary Slip */}
          <div
            className="pt-4 border-t font-mono-atelier text-[11px] flex flex-wrap items-center justify-between gap-2"
            style={{ borderColor: "var(--line-strong)" }}
          >
            <span style={{ color: "var(--ink-muted)" }}>Brief:</span>
            <span style={{ color: "var(--accent)" }}>
              {selectedStyle} • {selectedSize} • {selectedFinish}
            </span>
          </div>
        </div>

        {/* RIGHT: Inquiry Dispatch Form */}
        <div
          className="print-card rounded-3xl p-5 sm:p-8"
          style={{ background: "var(--bg-card)" }}
        >
          {receipt ? (
            <div className="h-full flex flex-col justify-center items-start space-y-5 py-6">
              <span className="atelier-stamp px-3 py-1 rounded text-[10px] font-mono-atelier uppercase tracking-[0.22em]">
                Dispatched • {receipt.ref}
              </span>
              <h3 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight">
                Thank you, {receipt.name}.
              </h3>
              <p
                className="text-sm leading-relaxed max-w-md"
                style={{ color: "var(--ink-soft)" }}
              >
                Your studio brief for a{" "}
                <strong>
                  {receipt.style} ({receipt.size}, {receipt.finish})
                </strong>{" "}
                has been sent to{" "}
                <span style={{ color: "var(--accent)" }}>
                  {receipt.recipients.join(" & ")}
                </span>
                . You can also connect on Instagram at{" "}
                <span style={{ color: "var(--accent)" }}>{artist.instagram}</span>.
              </p>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="px-5 py-2 rounded-full border text-xs font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:bg-[var(--accent-soft)]"
                style={{ borderColor: "var(--line-strong)" }}
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span
                    className="font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Your Name *
                  </span>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Riya Sharma"
                    className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)] transition"
                    style={{
                      background: "var(--bg-surface)",
                      borderColor: "var(--line)",
                      color: "var(--ink)",
                    }}
                  />
                </label>

                <label className="block">
                  <span
                    className="font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Email Address *
                  </span>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)] transition"
                    style={{
                      background: "var(--bg-surface)",
                      borderColor: "var(--line)",
                      color: "var(--ink)",
                    }}
                  />
                </label>
              </div>

              <label className="block">
                <span
                  className="font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Tell me about your idea *
                </span>
                <textarea
                  required
                  rows={4}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={`I'd love a ${selectedStyle.toLowerCase()} on ${selectedSize} paper (${selectedFinish.toLowerCase()})...`}
                  className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)] transition resize-none"
                  style={{
                    background: "var(--bg-surface)",
                    borderColor: "var(--line)",
                    color: "var(--ink)",
                  }}
                />
              </label>

              {error && (
                <div
                  className="rounded-2xl border p-3.5 text-xs space-y-2.5"
                  style={{
                    borderColor: "var(--accent)",
                    background: "var(--accent-soft)",
                    color: "var(--ink)",
                  }}
                >
                  <p className="leading-relaxed">{error.message}</p>
                  <a
                    href={error.mailtoHref}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono-atelier text-[11px] uppercase tracking-wider transition hover:opacity-90"
                    style={{ background: "var(--accent)", color: "#fffaf2" }}
                  >
                    Open in Email App →
                  </a>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full sm:w-auto px-6 py-3 sm:py-2.5 rounded-full text-xs font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:opacity-90 disabled:opacity-60 disabled:cursor-wait min-h-[44px] sm:min-h-0"
                  style={{ background: "var(--accent)", color: "#fffaf2" }}
                >
                  {sending ? "Sending Brief..." : "Send Studio Brief →"}
                </button>
                <span
                  className="font-mono-atelier text-[10px] text-center sm:text-right"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {artist.instagram} • {artist.location}
                </span>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
