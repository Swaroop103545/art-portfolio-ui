import { useEffect, useMemo, useRef, useState } from "react";
import {
  createArtwork,
  deleteArtwork,
  fetchArtworks,
  getActiveSession,
  getStoredToken,
  importStarterArtworks,
  isCloudMode,
  loginAdmin,
  logoutAdmin,
  reorderArtworks,
  resolveImageUrl,
  setStoredToken,
  updateArtwork,
} from "../utils/api.js";

const EMPTY_FORM = {
  title: "",
  category: "Sketch",
  medium: "Graphite pencil on sketch paper",
  date: "",
  story: "",
};

function todayLabel() {
  return new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function ArtworkFormModal({
  artwork,
  categories,
  saving,
  error,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(artwork);
  const [form, setForm] = useState(() =>
    artwork
      ? {
          title: artwork.title || "",
          category: artwork.category || "",
          medium: artwork.medium || "",
          date: artwork.date || "",
          story: artwork.story || "",
        }
      : { ...EMPTY_FORM, date: todayLabel() }
  );
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(
    artwork ? resolveImageUrl(artwork.imageUrl) : ""
  );
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function pickFile(selected) {
    if (!selected) return;
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const fd = new FormData();
    fd.append("title", form.title.trim());
    fd.append("category", form.category.trim());
    fd.append("medium", form.medium.trim());
    fd.append("date", form.date.trim());
    fd.append("story", form.story.trim());
    if (file) fd.append("image", file);
    onSave(fd, artwork?.ch);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-5"
      style={{
        background: "rgba(14, 12, 10, 0.85)",
        backdropFilter: "blur(8px)",
      }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? "Edit artwork" : "Add new artwork"}
    >
      <div
        className="atelier-scroll w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border p-5 sm:p-7 shadow-2xl"
        style={{
          background: "var(--bg-card)",
          borderColor: "var(--line-strong)",
          paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <p
              className="font-mono-atelier text-[10px] uppercase tracking-[0.22em]"
              style={{ color: "var(--accent)" }}
            >
              {isEditing ? `Editing Plate ${artwork.plate}` : "New Plate"}
            </p>
            <h2 className="font-editorial text-3xl font-semibold leading-tight mt-0.5">
              {isEditing ? artwork.title : "Upload Artwork"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full border flex items-center justify-center text-sm shrink-0 cursor-pointer hover:bg-[var(--accent-soft)]"
            style={{ borderColor: "var(--line-strong)" }}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Drag & Drop Image Upload */}
          <div>
            <div
              className="font-mono-atelier text-[10px] uppercase tracking-[0.18em] mb-1.5"
              style={{ color: "var(--ink-muted)" }}
            >
              Artwork Image {isEditing ? "(optional to replace)" : "*"}
            </div>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                pickFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-2xl border-2 border-dashed p-4 flex flex-col sm:flex-row items-center gap-4 cursor-pointer transition"
              style={{
                borderColor: dragOver ? "var(--accent)" : "var(--line-strong)",
                background: dragOver
                  ? "var(--accent-soft)"
                  : "var(--bg-surface)",
              }}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-24 h-24 rounded-xl object-contain border shrink-0 bg-[#f2ece1]"
                  style={{ borderColor: "var(--line)" }}
                />
              ) : (
                <div
                  className="w-24 h-24 rounded-xl border flex items-center justify-center text-2xl shrink-0"
                  style={{
                    borderColor: "var(--line)",
                    color: "var(--ink-muted)",
                    background: "var(--bg-paper)",
                  }}
                >
                  ＋
                </div>
              )}

              <div className="text-center sm:text-left min-w-0">
                <p className="text-sm font-medium">
                  {file ? file.name : "Drop an image here or click to browse"}
                </p>
                <p
                  className="font-mono-atelier text-[10px] mt-1"
                  style={{ color: "var(--ink-muted)" }}
                >
                  JPEG, PNG, WebP, or GIF • Max 10 MB
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => pickFile(e.target.files?.[0])}
                className="hidden"
                required={!isEditing}
              />
            </div>
          </div>

          {/* Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block sm:col-span-2">
              <span
                className="font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
                style={{ color: "var(--ink-muted)" }}
              >
                Title *
              </span>
              <input
                required
                type="text"
                value={form.title}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="e.g. Lotus at Dusk"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)]"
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
                Category *
              </span>
              <input
                required
                type="text"
                list="atelier-categories"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
                placeholder="Wildlife"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)]"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--line)",
                  color: "var(--ink)",
                }}
              />
              <datalist id="atelier-categories">
                {categories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </label>

            <label className="block">
              <span
                className="font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
                style={{ color: "var(--ink-muted)" }}
              >
                Date
              </span>
              <input
                type="text"
                value={form.date}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, date: e.target.value }))
                }
                placeholder="30 Dec 2026"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)]"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--line)",
                  color: "var(--ink)",
                }}
              />
            </label>

            <label className="block sm:col-span-2">
              <span
                className="font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
                style={{ color: "var(--ink-muted)" }}
              >
                Medium
              </span>
              <input
                type="text"
                value={form.medium}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, medium: e.target.value }))
                }
                placeholder="Graphite pencil on sketch paper"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)]"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--line)",
                  color: "var(--ink)",
                }}
              />
            </label>

            <label className="block sm:col-span-2">
              <span
                className="font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
                style={{ color: "var(--ink-muted)" }}
              >
                Story / Notes
              </span>
              <textarea
                rows={4}
                value={form.story}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, story: e.target.value }))
                }
                placeholder="Describe the inspiration, mood, or shading technique..."
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)] resize-none"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--line)",
                  color: "var(--ink)",
                }}
              />
            </label>
          </div>

          {error && (
            <div
              className="rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                borderColor: "var(--accent)",
                background: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            >
              {error}
            </div>
          )}

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 rounded-full border text-xs font-mono-atelier uppercase tracking-wider cursor-pointer hover:bg-[var(--accent-soft)]"
              style={{ borderColor: "var(--line-strong)" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-6 py-2.5 rounded-full text-xs font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:opacity-90 disabled:opacity-60"
              style={{ background: "var(--accent)", color: "#fffaf2" }}
            >
              {saving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Upload Artwork"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminPanel({
  artist,
  onBackToGallery,
  onArtworksChanged,
}) {
  const [token, setToken] = useState(() => (isCloudMode ? "" : getStoredToken()));
  const [userEmail, setUserEmail] = useState("");
  const [authChecked, setAuthChecked] = useState(false);
  const [loginEmail, setLoginEmail] = useState(artist.email || "");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [toast, setToast] = useState("");
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState("");

  const [modalState, setModalState] = useState(null); // null | { mode: 'create' } | { mode: 'edit', artwork }
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [confirmDeleteCh, setConfirmDeleteCh] = useState(null);

  const categories = useMemo(
    () => Array.from(new Set(artworks.map((a) => a.category).filter(Boolean))),
    [artworks]
  );

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  }

  async function loadList() {
    setLoading(true);
    setApiError("");
    try {
      const list = await fetchArtworks();
      setArtworks(list);
      onArtworksChanged?.(list);
    } catch (err) {
      setApiError(
        isCloudMode
          ? err.message || "Could not load artworks from Supabase."
          : "Cannot reach the local backend API on port 3001. Start it with `npm run dev:all` (or `npm run server`)."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const session = await getActiveSession();
        if (!active) return;
        if (session) {
          setToken(session.token);
          setUserEmail(session.email || "");
          await loadList();
        } else if (!isCloudMode) {
          setStoredToken("");
          setToken("");
        }
      } catch {
        if (active) {
          setApiError(
            isCloudMode
              ? "Could not connect to Supabase. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY."
              : "Backend API is offline. Run `npm run dev:all` to start both Vite and the Express server."
          );
        }
      }
      if (active) setAuthChecked(true);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const session = await loginAdmin(password, loginEmail);
      if (!isCloudMode) setStoredToken(session.token);
      setToken(session.token);
      setUserEmail(session.email || "");
      setPassword("");
      await loadList();
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    if (token) await logoutAdmin(token);
    if (!isCloudMode) setStoredToken("");
    setToken("");
    setUserEmail("");
    setArtworks([]);
  }

  async function handleImportStarter() {
    if (importing) return;
    setImporting(true);
    setApiError("");
    setImportStatus("Preparing starter artworks...");
    try {
      const list = await importStarterArtworks((msg) => setImportStatus(msg));
      setArtworks(list);
      onArtworksChanged?.(list);
      showToast(`Imported ${list.length} artworks into live cloud storage.`);
    } catch (err) {
      setApiError(err.message || "Failed to import starter artworks.");
    } finally {
      setImporting(false);
      setImportStatus("");
    }
  }

  async function handleSave(formData, editCh) {
    setSaving(true);
    setModalError("");
    try {
      if (editCh !== undefined) {
        await updateArtwork(token, editCh, formData);
        showToast("Artwork updated.");
      } else {
        await createArtwork(token, formData);
        showToast("New artwork uploaded.");
      }
      setModalState(null);
      await loadList();
    } catch (err) {
      setModalError(err.message);
      if (err.message.toLowerCase().includes("unauthorized")) {
        handleLogout();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(ch) {
    setApiError("");
    try {
      const res = await deleteArtwork(token, ch);
      setConfirmDeleteCh(null);
      setArtworks(res.artworks);
      onArtworksChanged?.(res.artworks);
      showToast("Artwork deleted.");
    } catch (err) {
      setApiError(err.message);
    }
  }

  async function handleMove(index, dir) {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= artworks.length) return;
    const nextList = [...artworks];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(targetIdx, 0, moved);

    setArtworks(nextList);
    try {
      const saved = await reorderArtworks(
        token,
        nextList.map((a) => a.ch)
      );
      setArtworks(saved);
      onArtworksChanged?.(saved);
      showToast("Plate order saved.");
    } catch (err) {
      setApiError(err.message);
      await loadList();
    }
  }

  return (
    <div className="relative min-h-screen flex flex-col">
      <div className="atelier-backdrop" aria-hidden="true" />
      <div className="atelier-grain" aria-hidden="true" />

      <div className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-10 flex-1">
        {/* Top Bar */}
        <header
          className="atelier-header rounded-2xl sm:rounded-full px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 mb-8"
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToGallery}
              className="px-3.5 py-1.5 rounded-full border text-xs font-mono-atelier uppercase tracking-wider cursor-pointer hover:bg-[var(--accent-soft)]"
              style={{ borderColor: "var(--line-strong)" }}
            >
              ← Gallery
            </button>
              <div className="leading-tight">
                <div className="font-display font-semibold text-sm sm:text-base flex items-center gap-2">
                  <span>Studio Admin</span>
                  <span
                    className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono-atelier uppercase tracking-wider border"
                    style={{
                      borderColor: isCloudMode
                        ? "rgba(22, 163, 74, 0.4)"
                        : "var(--line-strong)",
                      color: isCloudMode ? "#15803d" : "var(--ink-muted)",
                      background: isCloudMode
                        ? "rgba(22, 163, 74, 0.1)"
                        : "var(--bg-surface)",
                    }}
                  >
                    ● {isCloudMode ? "Live Cloud" : "Local"}
                  </span>
                </div>
                <div
                  className="font-mono-atelier text-[9px] uppercase tracking-[0.18em]"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {userEmail || artist.name}
                </div>
              </div>
          </div>

          {token && (
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={loadList}
                className="px-3.5 py-1.5 rounded-full border text-xs font-mono-atelier uppercase tracking-wider cursor-pointer hover:bg-[var(--accent-soft)]"
                style={{ borderColor: "var(--line-strong)" }}
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalError("");
                  setModalState({ mode: "create" });
                }}
                className="px-4 py-1.5 rounded-full text-xs font-mono-atelier uppercase tracking-wider cursor-pointer hover:opacity-90"
                style={{ background: "var(--accent)", color: "#fffaf2" }}
              >
                + Add Artwork
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-1.5 rounded-full border text-xs font-mono-atelier uppercase tracking-wider cursor-pointer hover:bg-[var(--accent-soft)]"
                style={{
                  borderColor: "var(--line)",
                  color: "var(--ink-muted)",
                }}
              >
                Sign Out
              </button>
            </div>
          )}
        </header>

        {/* Auth Gate */}
        {!authChecked ? (
          <div className="text-center py-20 font-mono-atelier text-xs uppercase tracking-widest opacity-60">
            Checking session...
          </div>
        ) : !token ? (
          <div className="max-w-md mx-auto mt-10 sm:mt-16">
            <div
              className="print-card rounded-3xl p-6 sm:p-8 space-y-5"
              style={{ background: "var(--bg-card)" }}
            >
              <div>
                <p
                  className="font-mono-atelier text-[10px] uppercase tracking-[0.22em]"
                  style={{ color: "var(--accent)" }}
                >
                  Protected Desk
                </p>
                <h1 className="font-editorial text-4xl font-semibold mt-1">
                  Sign in to manage plates
                </h1>
                <p
                  className="text-xs leading-relaxed mt-2"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {isCloudMode ? (
                    <>
                      Sign in with your Supabase admin email &amp; password to
                      upload, edit, reorder, and delete live artworks directly
                      on the site.
                    </>
                  ) : (
                    <>
                      Enter your <code>ADMIN_PASSWORD</code> from{" "}
                      <code>.env</code> (default is <code>atelier2026</code> if
                      unset). Make sure the local backend is running with{" "}
                      <code>npm run dev:all</code>.
                    </>
                  )}
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                {isCloudMode && (
                  <label className="block">
                    <span
                      className="font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      Admin Email
                    </span>
                    <input
                      required
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="artist@example.com"
                      className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)]"
                      style={{
                        background: "var(--bg-surface)",
                        borderColor: "var(--line)",
                        color: "var(--ink)",
                      }}
                    />
                  </label>
                )}

                <label className="block">
                  <span
                    className="font-mono-atelier text-[10px] uppercase tracking-[0.18em]"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Admin Password
                  </span>
                  <input
                    required
                    autoFocus={!isCloudMode}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)]"
                    style={{
                      background: "var(--bg-surface)",
                      borderColor: "var(--line)",
                      color: "var(--ink)",
                    }}
                  />
                </label>

                {loginError && (
                  <div
                    className="rounded-xl border px-3.5 py-2.5 text-xs"
                    style={{
                      borderColor: "var(--accent)",
                      background: "var(--accent-soft)",
                      color: "var(--accent)",
                    }}
                  >
                    {loginError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loggingIn}
                  className="w-full py-3 rounded-full text-xs font-mono-atelier uppercase tracking-wider cursor-pointer transition hover:opacity-90 disabled:opacity-60"
                  style={{ background: "var(--accent)", color: "#fffaf2" }}
                >
                  {loggingIn ? "Verifying..." : "Unlock Studio Admin →"}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {toast && (
              <div
                className="rounded-2xl border px-4 py-2.5 font-mono-atelier text-xs"
                style={{
                  background: "var(--bg-card)",
                  borderColor: "var(--accent)",
                  color: "var(--accent)",
                }}
              >
                ✓ {toast}
              </div>
            )}

            {apiError && (
              <div
                className="rounded-2xl border px-4 py-3 text-xs leading-relaxed"
                style={{
                  background: "var(--accent-soft)",
                  borderColor: "var(--accent)",
                  color: "var(--ink)",
                }}
              >
                {apiError}
              </div>
            )}

            <div className="flex items-end justify-between gap-2 px-1">
              <div>
                <h1 className="font-editorial text-3xl sm:text-4xl font-semibold">
                  Artwork Archive
                </h1>
                <p
                  className="font-mono-atelier text-[11px] mt-0.5"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {isCloudMode
                    ? `${artworks.length} live plates stored in Supabase Cloud — newest uploads appear first.`
                    : `${artworks.length} plates stored in public/artworks/ & server/artworks.json`}
                </p>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-16 font-mono-atelier text-xs uppercase tracking-widest opacity-60">
                Loading artworks...
              </div>
            ) : artworks.length === 0 ? (
              <div
                className="print-card rounded-3xl p-8 sm:p-10 text-center space-y-4"
                style={{ background: "var(--bg-card)" }}
              >
                <p className="font-editorial text-2xl">
                  {isCloudMode
                    ? "Your live cloud archive is empty"
                    : "No artworks yet"}
                </p>
                {importStatus && (
                  <p
                    className="font-mono-atelier text-xs"
                    style={{ color: "var(--accent)" }}
                  >
                    {importStatus}
                  </p>
                )}
                <div className="flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => setModalState({ mode: "create" })}
                    className="px-5 py-2.5 rounded-full text-xs font-mono-atelier uppercase tracking-wider cursor-pointer disabled:opacity-60"
                    style={{ background: "var(--accent)", color: "#fffaf2" }}
                  >
                    + Upload Your First Sketch
                  </button>
                  {isCloudMode && (
                    <button
                      type="button"
                      disabled={importing}
                      onClick={handleImportStarter}
                      className="px-5 py-2.5 rounded-full border text-xs font-mono-atelier uppercase tracking-wider cursor-pointer hover:bg-[var(--accent-soft)] disabled:opacity-60"
                      style={{ borderColor: "var(--line-strong)" }}
                    >
                      {importing
                        ? "Importing..."
                        : "Import Starter Portfolio"}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {artworks.map((art, idx) => (
                  <div
                    key={art.ch}
                    className="print-card rounded-2xl p-3.5 sm:p-4 flex gap-3.5 sm:gap-4 items-start"
                    style={{ background: "var(--bg-card)" }}
                  >
                    <img
                      src={resolveImageUrl(art.imageUrl)}
                      alt={art.title}
                      className="w-20 h-24 sm:w-24 sm:h-28 rounded-xl object-contain border shrink-0 bg-[#f2ece1]"
                      style={{ borderColor: "var(--line)" }}
                    />

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-mono-atelier text-[10px] uppercase tracking-[0.16em]"
                          style={{ color: "var(--accent)" }}
                        >
                          Plate {art.plate} • {art.category}
                        </span>
                        <span
                          className="font-mono-atelier text-[10px] shrink-0"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          {art.date}
                        </span>
                      </div>

                      <h3 className="font-editorial text-xl font-semibold leading-tight truncate">
                        {art.title}
                      </h3>

                      <p
                        className="text-xs leading-relaxed line-clamp-2"
                        style={{ color: "var(--ink-soft)" }}
                      >
                        {art.story || "No story added yet."}
                      </p>

                      {/* Actions */}
                      <div className="pt-2 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setModalError("");
                            setModalState({ mode: "edit", artwork: art });
                          }}
                          className="px-3 py-1 rounded-full border text-[10px] font-mono-atelier uppercase tracking-wider cursor-pointer hover:bg-[var(--accent-soft)]"
                          style={{ borderColor: "var(--line-strong)" }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          className="w-7 h-7 rounded-full border text-xs flex items-center justify-center cursor-pointer disabled:opacity-35 hover:bg-[var(--accent-soft)]"
                          style={{ borderColor: "var(--line)" }}
                          title="Move up"
                          aria-label="Move plate earlier"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === artworks.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          className="w-7 h-7 rounded-full border text-xs flex items-center justify-center cursor-pointer disabled:opacity-35 hover:bg-[var(--accent-soft)]"
                          style={{ borderColor: "var(--line)" }}
                          title="Move down"
                          aria-label="Move plate later"
                        >
                          ↓
                        </button>

                        {confirmDeleteCh === art.ch ? (
                          <div className="flex items-center gap-1.5 ml-auto">
                            <button
                              type="button"
                              onClick={() => handleDelete(art.ch)}
                              className="px-2.5 py-1 rounded-full text-[10px] font-mono-atelier uppercase cursor-pointer"
                              style={{
                                background: "#b91c1c",
                                color: "#fff",
                              }}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCh(null)}
                              className="px-2 py-1 rounded-full border text-[10px] font-mono-atelier uppercase cursor-pointer"
                              style={{ borderColor: "var(--line)" }}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCh(art.ch)}
                            className="ml-auto px-3 py-1 rounded-full border text-[10px] font-mono-atelier uppercase tracking-wider cursor-pointer hover:bg-red-500/10"
                            style={{
                              borderColor: "var(--line)",
                              color: "#b91c1c",
                            }}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {modalState && (
        <ArtworkFormModal
          artwork={modalState.mode === "edit" ? modalState.artwork : null}
          categories={categories}
          saving={saving}
          error={modalError}
          onClose={() => setModalState(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
