import { ARTWORKS } from "../data/portfolio.js";
import { STORAGE_BUCKET, isSupabaseConfigured, supabase } from "./supabase.js";

const TOKEN_KEY = "atelier_admin_token";
const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export const isCloudMode = isSupabaseConfigured;

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

function isJsonResponse(res) {
  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json");
}

/** Handles both full CDN URLs (Supabase) and relative bundled paths (artworks/...) */
export function resolveImageUrl(imageUrl) {
  if (!imageUrl) return "";
  if (/^(https?:|data:|blob:)/i.test(imageUrl)) return imageUrl;
  const clean = imageUrl.replace(/^\/+/, "");
  return `${import.meta.env.BASE_URL}${clean}`;
}

export function getStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setStoredToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function parseJsonSafe(res) {
  if (!isJsonResponse(res)) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function sanitizeSlug(name) {
  return (
    String(name || "artwork")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "artwork"
  );
}

const MIME_EXT = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

function rowToArtwork(row, idx) {
  return {
    id: row.id,
    ch: row.ch,
    plate: row.plate || String(idx + 1).padStart(2, "0"),
    title: row.title,
    category: row.category,
    medium: row.medium,
    date: row.date,
    imageUrl: row.image_url,
    storagePath: row.storage_path || null,
    story: row.story || "",
    sortOrder: row.sort_order ?? idx,
    scatter: {
      x: row.scatter_x ?? 4,
      y: row.scatter_y ?? 5,
      rot: row.scatter_rot ?? 0,
      z: row.scatter_z ?? idx + 1,
    },
  };
}

async function renumberSupabasePlates(rows) {
  const ordered = rows.map((row, idx) => ({
    id: row.id,
    plate: String(idx + 1).padStart(2, "0"),
    sort_order: idx,
  }));

  await Promise.all(
    ordered.map((item) =>
      supabase
        .from("artworks")
        .update({ plate: item.plate, sort_order: item.sort_order })
        .eq("id", item.id)
    )
  );
}

async function fetchSupabaseRows() {
  const { data, error } = await supabase
    .from("artworks")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message || "Failed to load artworks.");
  return data || [];
}

async function uploadToSupabaseStorage(file, titleHint) {
  if (!MIME_EXT[file.type]) {
    throw new Error("Only JPEG, PNG, WebP, and GIF images are allowed.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Image must be 10 MB or smaller.");
  }

  const ext = MIME_EXT[file.type];
  const fileName = `${sanitizeSlug(titleHint)}-${Date.now().toString(36)}${ext}`;
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(fileName, file, {
      cacheControl: "31536000",
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || "Image upload failed.");
  }

  const { data: urlData } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(fileName);

  return {
    storagePath: fileName,
    imageUrl: urlData.publicUrl,
  };
}

// -----------------------------------------------------------------------------
// PUBLIC FETCH
// -----------------------------------------------------------------------------

/** Strict live backend fetch (used by AdminPanel) */
export async function fetchArtworks() {
  if (isCloudMode) {
    const rows = await fetchSupabaseRows();
    return rows.map(rowToArtwork);
  }

  const res = await fetch(apiUrl("/api/artworks"), {
    headers: { Accept: "application/json" },
  });
  if (!res.ok || !isJsonResponse(res)) {
    throw new Error("API unavailable");
  }
  return res.json();
}

/** Public gallery fetch: Supabase -> Local API -> static public/artworks.json */
export async function fetchPublicArtworks() {
  if (isCloudMode) {
    const rows = await fetchSupabaseRows();
    if (rows.length > 0) return rows.map(rowToArtwork);
  } else {
    try {
      const data = await fetchArtworks();
      if (Array.isArray(data) && data.length > 0) return data;
    } catch {
      // Fall through to static artworks.json
    }
  }

  const staticRes = await fetch(`${import.meta.env.BASE_URL}artworks.json`, {
    headers: { Accept: "application/json" },
  });
  if (!staticRes.ok || !isJsonResponse(staticRes)) {
    throw new Error("Static artworks.json unavailable");
  }
  return staticRes.json();
}

// -----------------------------------------------------------------------------
// AUTH
// -----------------------------------------------------------------------------

export async function getActiveSession() {
  if (isCloudMode) {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data?.session) return null;
    return {
      token: data.session.access_token,
      email: data.session.user?.email || "",
    };
  }

  const token = getStoredToken();
  if (!token) return null;
  const ok = await verifyAdminToken(token);
  return ok ? { token, email: "" } : null;
}

export async function verifyAdminToken(token) {
  if (isCloudMode) {
    const { data } = await supabase.auth.getSession();
    return Boolean(data?.session);
  }

  const res = await fetch(apiUrl("/api/auth/verify"), {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.ok && isJsonResponse(res);
}

export async function loginAdmin(password, email = "") {
  if (isCloudMode) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data?.session) {
      throw new Error(error?.message || "Invalid email or password.");
    }
    return {
      token: data.session.access_token,
      email: data.session.user?.email || email.trim(),
    };
  }

  const res = await fetch(apiUrl("/api/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ password }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.token) {
    throw new Error(
      data?.error || "Login failed. Is the local backend server running?"
    );
  }
  return { token: data.token, email: "" };
}

export async function logoutAdmin(token) {
  if (isCloudMode) {
    await supabase.auth.signOut().catch(() => {});
    return;
  }

  await fetch(apiUrl("/api/auth/logout"), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {});
}

// -----------------------------------------------------------------------------
// CRUD (CREATE / UPDATE / REORDER / DELETE)
// -----------------------------------------------------------------------------

export async function createArtwork(token, formData) {
  if (isCloudMode) {
    const title = String(formData.get("title") || "").trim();
    const category = String(formData.get("category") || "").trim() || "Sketch";
    const medium =
      String(formData.get("medium") || "").trim() ||
      "Graphite pencil on sketch paper";
    const date =
      String(formData.get("date") || "").trim() ||
      new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    const story = String(formData.get("story") || "").trim();
    const file = formData.get("image");

    if (!title) throw new Error("Title is required.");
    if (!file || typeof file === "string") {
      throw new Error("An artwork image is required.");
    }

    const uploaded = await uploadToSupabaseStorage(file, title);
    const existing = await fetchSupabaseRows();
    const maxCh = existing.reduce((m, r) => Math.max(m, Number(r.ch) || 0), 0);
    const maxZ = existing.reduce(
      (m, r) => Math.max(m, Number(r.scatter_z) || 0),
      0
    );
    const minSort = existing.reduce(
      (m, r) => Math.min(m, Number(r.sort_order) || 0),
      0
    );

    const { data: inserted, error } = await supabase
      .from("artworks")
      .insert({
        ch: maxCh + 1,
        plate: "01",
        title,
        category,
        medium,
        date,
        image_url: uploaded.imageUrl,
        storage_path: uploaded.storagePath,
        story,
        scatter_x: 4,
        scatter_y: 5,
        scatter_rot: -3.2,
        scatter_z: maxZ + 1,
        sort_order: minSort - 1,
      })
      .select()
      .single();

    if (error) {
      // Roll back uploaded file on DB insert failure
      await supabase.storage.from(STORAGE_BUCKET).remove([uploaded.storagePath]);
      throw new Error(error.message || "Failed to save artwork.");
    }

    await renumberSupabasePlates([inserted, ...existing]);
    return rowToArtwork(inserted, 0);
  }

  const res = await fetch(apiUrl("/api/artworks"), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data) {
    throw new Error(data?.error || "Failed to upload artwork.");
  }
  return data;
}

export async function updateArtwork(token, ch, formData) {
  if (isCloudMode) {
    const existing = await fetchSupabaseRows();
    const current = existing.find((r) => Number(r.ch) === Number(ch));
    if (!current) throw new Error("Artwork not found.");

    const title = String(formData.get("title") ?? current.title).trim();
    if (!title) throw new Error("Title cannot be empty.");

    const file = formData.get("image");
    let nextImageUrl = current.image_url;
    let nextStoragePath = current.storage_path;
    let uploadedNewPath = null;

    if (file && typeof file !== "string" && file.size > 0) {
      const uploaded = await uploadToSupabaseStorage(file, title);
      nextImageUrl = uploaded.imageUrl;
      nextStoragePath = uploaded.storagePath;
      uploadedNewPath = uploaded.storagePath;
    }

    const { data: updated, error } = await supabase
      .from("artworks")
      .update({
        title,
        category:
          String(formData.get("category") ?? current.category).trim() ||
          current.category,
        medium:
          String(formData.get("medium") ?? current.medium).trim() ||
          current.medium,
        date:
          String(formData.get("date") ?? current.date).trim() || current.date,
        story: String(formData.get("story") ?? current.story).trim(),
        image_url: nextImageUrl,
        storage_path: nextStoragePath,
      })
      .eq("id", current.id)
      .select()
      .single();

    if (error) {
      if (uploadedNewPath) {
        await supabase.storage.from(STORAGE_BUCKET).remove([uploadedNewPath]);
      }
      throw new Error(error.message || "Failed to update artwork.");
    }

    if (uploadedNewPath && current.storage_path) {
      await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([current.storage_path])
        .catch(() => {});
    }

    return rowToArtwork(updated, existing.indexOf(current));
  }

  const res = await fetch(apiUrl(`/api/artworks/${ch}`), {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data) {
    throw new Error(data?.error || "Failed to update artwork.");
  }
  return data;
}

export async function reorderArtworks(token, order) {
  if (isCloudMode) {
    const existing = await fetchSupabaseRows();
    const byCh = new Map(existing.map((r) => [Number(r.ch), r]));
    const ordered = [];

    for (const ch of order) {
      if (byCh.has(Number(ch))) {
        ordered.push(byCh.get(Number(ch)));
        byCh.delete(Number(ch));
      }
    }
    for (const leftover of byCh.values()) {
      ordered.push(leftover);
    }

    await renumberSupabasePlates(ordered);
    const refreshed = await fetchSupabaseRows();
    return refreshed.map(rowToArtwork);
  }

  const res = await fetch(apiUrl("/api/artworks/reorder"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ order }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data) {
    throw new Error(data?.error || "Failed to reorder artworks.");
  }
  return data;
}

export async function deleteArtwork(token, ch) {
  if (isCloudMode) {
    const existing = await fetchSupabaseRows();
    const target = existing.find((r) => Number(r.ch) === Number(ch));
    if (!target) throw new Error("Artwork not found.");

    const { error } = await supabase
      .from("artworks")
      .delete()
      .eq("id", target.id);
    if (error) throw new Error(error.message || "Failed to delete artwork.");

    if (target.storage_path) {
      await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([target.storage_path])
        .catch(() => {});
    }

    const remaining = existing.filter((r) => r.id !== target.id);
    await renumberSupabasePlates(remaining);
    const refreshed = await fetchSupabaseRows();
    return { ok: true, artworks: refreshed.map(rowToArtwork) };
  }

  const res = await fetch(apiUrl(`/api/artworks/${ch}`), {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data) {
    throw new Error(data?.error || "Failed to delete artwork.");
  }
  return data;
}

/** One-click helper in Cloud Admin to import bundled starter artworks into Supabase */
export async function importStarterArtworks(onProgress) {
  if (!isCloudMode) throw new Error("Supabase is not configured.");

  let seedList = ARTWORKS;
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}artworks.json`);
    if (res.ok && isJsonResponse(res)) {
      const json = await res.json();
      if (Array.isArray(json) && json.length > 0) seedList = json;
    }
  } catch {
    // use bundled ARTWORKS fallback
  }

  const existing = await fetchSupabaseRows();
  const usedCh = new Set(existing.map((r) => Number(r.ch)));
  let nextCh = existing.reduce((m, r) => Math.max(m, Number(r.ch) || 0), 0);

  for (let i = 0; i < seedList.length; i++) {
    const art = seedList[i];
    onProgress?.(`Importing ${i + 1} / ${seedList.length}: ${art.title}`);

    const imgRes = await fetch(resolveImageUrl(art.imageUrl));
    if (!imgRes.ok) continue;
    const blob = await imgRes.blob();
    const mime = blob.type || "image/jpeg";
    const file = new File([blob], `${sanitizeSlug(art.title)}.jpg`, {
      type: MIME_EXT[mime] ? mime : "image/jpeg",
    });

    const uploaded = await uploadToSupabaseStorage(file, art.title);
    const chVal = usedCh.has(Number(art.ch)) ? ++nextCh : Number(art.ch);
    usedCh.add(chVal);
    nextCh = Math.max(nextCh, chVal);

    await supabase.from("artworks").insert({
      ch: chVal,
      plate: String(i + 1).padStart(2, "0"),
      title: art.title,
      category: art.category || "Sketch",
      medium: art.medium || "Graphite pencil on sketch paper",
      date: art.date || "",
      image_url: uploaded.imageUrl,
      storage_path: uploaded.storagePath,
      story: art.story || "",
      scatter_x: art.scatter?.x ?? 4,
      scatter_y: art.scatter?.y ?? 5,
      scatter_rot: art.scatter?.rot ?? 0,
      scatter_z: art.scatter?.z ?? i + 1,
      sort_order: i,
    });
  }

  const refreshed = await fetchSupabaseRows();
  await renumberSupabasePlates(refreshed);
  return (await fetchSupabaseRows()).map(rowToArtwork);
}
