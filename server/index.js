import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import multer from "multer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const ARTWORKS_JSON = path.join(__dirname, "artworks.json");
const PUBLIC_ARTWORKS_JSON = path.join(ROOT_DIR, "public", "artworks.json");
const UPLOAD_DIR = path.join(ROOT_DIR, "public", "artworks");
const ENV_FILE = path.join(ROOT_DIR, ".env");

// Load simple KEY=VALUE entries from root .env if present (no extra dependency)
if (fs.existsSync(ENV_FILE)) {
  const lines = fs.readFileSync(ENV_FILE, "utf-8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const PORT = Number(process.env.PORT) || 3001;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "atelier2026";
const IS_DEFAULT_PASSWORD = !process.env.ADMIN_PASSWORD;

// Ensure upload directory exists
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// In-memory session tokens (valid until server restart or logout)
const activeSessions = new Set();

function safeComparePassword(input, expected) {
  const a = Buffer.from(String(input || ""), "utf-8");
  const b = Buffer.from(String(expected), "utf-8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function readArtworks() {
  if (!fs.existsSync(ARTWORKS_JSON)) return [];
  const raw = fs.readFileSync(ARTWORKS_JSON, "utf-8");
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

function writeArtworks(list) {
  const payload = JSON.stringify(list, null, 2);
  const tmpFile = `${ARTWORKS_JSON}.tmp`;
  fs.writeFileSync(tmpFile, payload, "utf-8");
  fs.renameSync(tmpFile, ARTWORKS_JSON);

  // Mirror to public/artworks.json so static hosts like Netlify serve the latest list
  fs.mkdirSync(path.dirname(PUBLIC_ARTWORKS_JSON), { recursive: true });
  const publicTmpFile = `${PUBLIC_ARTWORKS_JSON}.tmp`;
  fs.writeFileSync(publicTmpFile, payload, "utf-8");
  fs.renameSync(publicTmpFile, PUBLIC_ARTWORKS_JSON);
}

function renumberPlates(list) {
  return list.map((art, idx) => ({
    ...art,
    plate: String(idx + 1).padStart(2, "0"),
  }));
}

function sanitizeSlug(name) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "artwork"
  );
}

function defaultScatter(idx) {
  const col = idx % 3;
  const row = Math.floor(idx / 3) % 3;
  const rot = Number(((idx % 2 === 0 ? -1 : 1) * (2 + (idx % 4))).toFixed(1));
  return {
    x: Math.min(72, col * 31 + 5),
    y: Math.min(70, row * 31 + 4),
    rot,
    z: idx + 1,
  };
}

function removeFileIfUnused(imageUrl, artworks) {
  if (!imageUrl || !imageUrl.startsWith("artworks/")) return;
  const stillUsed = artworks.some((a) => a.imageUrl === imageUrl);
  if (stillUsed) return;

  const fileName = path.basename(imageUrl);
  const fullPath = path.resolve(UPLOAD_DIR, fileName);
  if (!fullPath.startsWith(UPLOAD_DIR)) return;
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}

// Multer storage config
const ALLOWED_MIME = new Map([
  ["image/jpeg", ".jpg"],
  ["image/jpg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = ALLOWED_MIME.get(file.mimetype) || ".jpg";
    const base = sanitizeSlug(
      req.body?.title || path.parse(file.originalname).name
    );
    const stamp = Date.now().toString(36);
    cb(null, `${base}-${stamp}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new Error("Only JPEG, PNG, WebP, and GIF images are allowed."));
      return;
    }
    cb(null, true);
  },
});

function requireAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token || !activeSessions.has(token)) {
    return res.status(401).json({ error: "Unauthorized. Please log in again." });
  }
  req.authToken = token;
  next();
}

const app = express();
app.use(cors());
app.use(express.json());
app.use("/artworks", express.static(UPLOAD_DIR));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, count: readArtworks().length });
});

// Public: list artworks
app.get("/api/artworks", (_req, res) => {
  try {
    res.json(readArtworks());
  } catch (err) {
    res.status(500).json({ error: "Failed to read artworks database." });
  }
});

// Auth: verify session
app.get("/api/auth/verify", requireAuth, (_req, res) => {
  res.json({ ok: true });
});

// Auth: login
app.post("/api/auth/login", (req, res) => {
  const { password } = req.body || {};
  if (!safeComparePassword(password, ADMIN_PASSWORD)) {
    return res.status(401).json({ error: "Incorrect admin password." });
  }
  const token = crypto.randomBytes(24).toString("hex");
  activeSessions.add(token);
  res.json({ token });
});

// Auth: logout
app.post("/api/auth/logout", requireAuth, (req, res) => {
  activeSessions.delete(req.authToken);
  res.json({ ok: true });
});

// Create new artwork (with uploaded image)
app.post(
  "/api/artworks",
  requireAuth,
  upload.single("image"),
  (req, res) => {
    try {
      const title = String(req.body?.title || "").trim();
      const category = String(req.body?.category || "").trim() || "Sketch";
      const medium =
        String(req.body?.medium || "").trim() ||
        "Graphite pencil on sketch paper";
      const date =
        String(req.body?.date || "").trim() ||
        new Date().toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
      const story = String(req.body?.story || "").trim();

      if (!title) {
        if (req.file) fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: "Title is required." });
      }
      if (!req.file) {
        return res.status(400).json({ error: "An artwork image is required." });
      }

      const artworks = readArtworks();
      const maxCh = artworks.reduce((max, a) => Math.max(max, Number(a.ch) || 0), 0);
      const maxZ = artworks.reduce(
        (max, a) => Math.max(max, Number(a.scatter?.z) || 0),
        0
      );
      const nextCh = maxCh + 1;

      const created = {
        ch: nextCh,
        plate: "01",
        title,
        category,
        medium,
        date,
        imageUrl: `artworks/${req.file.filename}`,
        story,
        scatter: { x: 4, y: 5, rot: -3.2, z: maxZ + 1 },
      };

      const updated = renumberPlates([created, ...artworks]);
      writeArtworks(updated);
      res.status(201).json(updated[0]);
    } catch (err) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({ error: err.message || "Failed to save artwork." });
    }
  }
);

// Update existing artwork (metadata + optional replacement image)
app.put(
  "/api/artworks/:ch",
  requireAuth,
  upload.single("image"),
  (req, res) => {
    try {
      const ch = Number(req.params.ch);
      const artworks = readArtworks();
      const idx = artworks.findIndex((a) => Number(a.ch) === ch);

      if (idx === -1) {
        if (req.file && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(404).json({ error: "Artwork not found." });
      }

      const current = artworks[idx];
      const nextTitle =
        req.body?.title !== undefined
          ? String(req.body.title).trim()
          : current.title;

      if (!nextTitle) {
        if (req.file && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({ error: "Title cannot be empty." });
      }

      const oldImageUrl = current.imageUrl;
      const nextImageUrl = req.file
        ? `artworks/${req.file.filename}`
        : oldImageUrl;

      artworks[idx] = {
        ...current,
        title: nextTitle,
        category:
          req.body?.category !== undefined
            ? String(req.body.category).trim() || current.category
            : current.category,
        medium:
          req.body?.medium !== undefined
            ? String(req.body.medium).trim() || current.medium
            : current.medium,
        date:
          req.body?.date !== undefined
            ? String(req.body.date).trim() || current.date
            : current.date,
        story:
          req.body?.story !== undefined
            ? String(req.body.story).trim()
            : current.story,
        imageUrl: nextImageUrl,
      };

      writeArtworks(artworks);

      if (req.file && oldImageUrl !== nextImageUrl) {
        removeFileIfUnused(oldImageUrl, artworks);
      }

      res.json(artworks[idx]);
    } catch (err) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res
        .status(500)
        .json({ error: err.message || "Failed to update artwork." });
    }
  }
);

// Reorder artworks
app.post("/api/artworks/reorder", requireAuth, (req, res) => {
  try {
    const order = req.body?.order;
    if (!Array.isArray(order) || order.length === 0) {
      return res.status(400).json({ error: "Order array is required." });
    }

    const artworks = readArtworks();
    const map = new Map(artworks.map((a) => [Number(a.ch), a]));
    const reordered = [];

    for (const chRaw of order) {
      const ch = Number(chRaw);
      if (map.has(ch)) {
        reordered.push(map.get(ch));
        map.delete(ch);
      }
    }
    // Keep any remaining items not listed in `order`
    for (const item of map.values()) {
      reordered.push(item);
    }

    const finalized = renumberPlates(reordered);
    writeArtworks(finalized);
    res.json(finalized);
  } catch (err) {
    res.status(500).json({ error: "Failed to reorder artworks." });
  }
});

// Delete artwork
app.delete("/api/artworks/:ch", requireAuth, (req, res) => {
  try {
    const ch = Number(req.params.ch);
    const artworks = readArtworks();
    const target = artworks.find((a) => Number(a.ch) === ch);
    if (!target) {
      return res.status(404).json({ error: "Artwork not found." });
    }

    const remaining = renumberPlates(
      artworks.filter((a) => Number(a.ch) !== ch)
    );
    writeArtworks(remaining);
    removeFileIfUnused(target.imageUrl, remaining);

    res.json({ ok: true, artworks: remaining });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete artwork." });
  }
});

// Friendly multer / generic error handler
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "Image must be 10 MB or smaller." });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(400).json({ error: err.message || "Request error." });
  }
  res.status(500).json({ error: "Unexpected server error." });
});

app.listen(PORT, () => {
  console.log(`\n🎨 Graphite Atelier API running on http://localhost:${PORT}`);
  console.log(`📁 Artworks JSON: ${ARTWORKS_JSON}`);
  console.log(`🖼  Uploads folder: ${UPLOAD_DIR}`);
  if (IS_DEFAULT_PASSWORD) {
    console.log(
      `🔑 Using default ADMIN_PASSWORD="atelier2026" (set ADMIN_PASSWORD in .env to change it)\n`
    );
  } else {
    console.log(`🔑 Loaded ADMIN_PASSWORD from environment/.env\n`);
  }
});
