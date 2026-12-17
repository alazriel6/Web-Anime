import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import pool from "./db.js";
import { createAnimeAdminRouter } from "./animeAdmin.js";
import { createAnimeImportRouter } from "./animeImport.js";
import { createImageMediaRouter } from "./imageMedia.js";
import { createAnimeDiscoveryRouter, createAnimeDiscoveryService, createAniListDiscovery } from "./animeDiscovery.js";
import { createAnimeExploreRouter, createAnimeExploreService } from "./animeExplore.js";
import { pathToFileURL } from "node:url";

dotenv.config();
const app = express();

const isProduction = process.env.NODE_ENV === "production";
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:")) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(express.json());

// Custom lightweight cookie parser untuk membaca httpOnly cookie
app.use((req, res, next) => {
  req.cookies = {};
  if (req.headers.cookie) {
    req.headers.cookie.split(";").forEach((cookie) => {
      const parts = cookie.split("=");
      const name = parts[0]?.trim();
      if (name) {
        req.cookies[name] = decodeURIComponent(parts.slice(1).join("=").trim());
      }
    });
  }
  next();
});

// Rate limiting untuk mencegah brute-force login pada endpoint admin
const loginAttempts = new Map();

const checkLoginRateLimit = (req, res, next) => {
  const ip = req.ip || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown";
  const now = Date.now();
  const record = loginAttempts.get(ip);

  if (record) {
    if (now < record.resetTime) {
      if (record.count >= 5) {
        const remainingMinutes = Math.ceil((record.resetTime - now) / 60000);
        return res.status(429).json({
          success: false,
          error: `Terlalu banyak percobaan login gagal. Demi keamanan, silakan coba lagi dalam ${remainingMinutes} menit.`
        });
      }
    } else {
      loginAttempts.delete(ip);
    }
  }
  next();
};

const recordFailedLogin = (ip) => {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (record && now < record.resetTime) {
    record.count += 1;
  } else {
    loginAttempts.set(ip, { count: 1, resetTime: now + 15 * 60 * 1000 });
  }
};

const resetLoginAttempts = (ip) => {
  loginAttempts.delete(ip);
};

// Middleware verifikasi token JWT admin (dari httpOnly cookie atau Bearer header)
const verifyAdmin = (req, res, next) => {
  try {
    let token = req.cookies?.jacob_token;

    if (!token && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader.startsWith("Bearer ")) {
        token = authHeader.substring(7).trim();
      }
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: "Akses ditolak. Silakan login sebagai Admin Jacob terlebih dahulu."
      });
    }

    const secret = process.env.JWT_SECRET || "jacob_super_secret_anime_jwt_key_2026_99a8b7c6d5e4f3";
    const decoded = jwt.verify(token, secret);

    const adminUsername = process.env.ADMIN_USERNAME || "jacob";
    if (decoded.role !== "admin" || decoded.username.toLowerCase() !== adminUsername.toLowerCase()) {
      return res.status(403).json({
        success: false,
        error: "Akses terlarang. Anda bukan admin Jacob."
      });
    }

    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: "Sesi login kedaluwarsa atau tidak valid. Silakan login kembali."
    });
  }
};

// ==========================================
// ADMIN AUTHENTICATION ENDPOINTS
// ==========================================

// POST /api/admin/login
app.post("/api/admin/login", checkLoginRateLimit, async (req, res) => {
  const ip = req.ip || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown";
  try {
    const { username, password } = req.body;
    const adminUsername = process.env.ADMIN_USERNAME || "jacob";
    const adminPassword = process.env.ADMIN_PASSWORD || "JacobAnime2026!";
    const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;

    if (!username || !password) {
      return res.status(400).json({ success: false, error: "Username dan password wajib diisi." });
    }

    const isUsernameMatch = username.trim().toLowerCase() === adminUsername.toLowerCase();
    let isPasswordMatch = false;

    if (isUsernameMatch) {
      if (adminPasswordHash) {
        isPasswordMatch = await bcrypt.compare(password, adminPasswordHash);
      } else if (adminPassword.startsWith("$2a$") || adminPassword.startsWith("$2b$")) {
        isPasswordMatch = await bcrypt.compare(password, adminPassword);
      } else {
        isPasswordMatch = password === adminPassword;
      }
    }

    if (!isUsernameMatch || !isPasswordMatch) {
      recordFailedLogin(ip);
      await new Promise((resolve) => setTimeout(resolve, 600));
      return res.status(401).json({
        success: false,
        error: "Username atau password admin salah."
      });
    }

    resetLoginAttempts(ip);

    const secret = process.env.JWT_SECRET || "jacob_super_secret_anime_jwt_key_2026_99a8b7c6d5e4f3";
    const token = jwt.sign(
      {
        username: adminUsername,
        role: "admin",
      },
      secret,
      { expiresIn: "7d" }
    );

    res.cookie("jacob_token", token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/"
    });

    res.json({
      success: true,
      message: "Login berhasil sebagai Admin Jacob",
      user: {
        username: adminUsername,
        role: "admin"
      }
    });
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ success: false, error: "Terjadi kesalahan server saat login" });
  }
});

// GET /api/admin/me - Cek session aktif
app.get("/api/admin/me", verifyAdmin, (req, res) => {
  res.json({
    authenticated: true,
    user: {
      username: req.user.username,
      role: req.user.role
    }
  });
});

// POST /api/admin/logout - Hapus cookie httpOnly
app.post("/api/admin/logout", (req, res) => {
  res.clearCookie("jacob_token", {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/"
  });
  res.json({ success: true, message: "Berhasil logout" });
});

// GET all anime
const discovery = createAnimeDiscoveryService({ fallbackLookup: createAniListDiscovery() });
const explore = createAnimeExploreService();
app.use("/api/discovery/anime", createAnimeDiscoveryRouter(discovery));
app.use("/api/explore", createAnimeExploreRouter(explore));
app.use("/api/media/image", createImageMediaRouter(pool, verifyAdmin, undefined, url => discovery.isPublicImage(url) || explore.isPublicImage(url)));
app.get("/api/admin/capabilities", verifyAdmin, (req, res) => {
  res.set("Cache-Control", "no-store").json({ separate_detail_banner: true });
});

app.use("/api/admin/anime-import", createAnimeImportRouter(verifyAdmin));

app.get("/api/anime", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        a.id, 
        a.title, 
        a.image, 
        a.release_date,
        a.note,
        a.rating,
        a.url,
        a.total_episodes,
        a.mal_score,
        a.click_count,
        COALESCE(j.watch_status, 'untracked') AS watch_status,
        COALESCE(j.watched_episodes, 0) AS watched_episodes,
        j.studio,
        j.anime_type,
        j.duration_minutes,
        COALESCE(j.featured, FALSE) AS featured,
        COALESCE(j.banner_image, '') AS banner_image,
        COALESCE(j.banner_position_x, 50) AS banner_position_x,
        COALESCE(j.banner_position_y, 50) AS banner_position_y,
        COALESCE(j.banner_zoom, 1) AS banner_zoom,
        j.mal_id,
        j.metadata_source_url,
        COALESCE(j.detail_banner_image, '') AS detail_banner_image,
        COALESCE(j.detail_banner_position_x, 50) AS detail_banner_position_x,
        COALESCE(j.detail_banner_position_y, 50) AS detail_banner_position_y,
        COALESCE(j.detail_banner_zoom, 1) AS detail_banner_zoom,
        LEFT(j.synopsis, 360) AS synopsis_excerpt,
        COALESCE(LENGTH(TRIM(j.jacob_review)) > 0, FALSE) AS has_review,
        ARRAY_AGG(DISTINCT g.name) AS genres,
        ARRAY_AGG(DISTINCT CONCAT(s.season, ' ', s.year)) FILTER (WHERE s.id IS NOT NULL) AS seasons
      FROM anime a
      LEFT JOIN anime_journal j ON j.anime_id = a.id
      LEFT JOIN anime_genres ag ON a.id = ag.anime_id
      LEFT JOIN genres g ON ag.genre_id = g.id
      LEFT JOIN anime_seasons asn ON a.id = asn.anime_id
      LEFT JOIN seasons s ON asn.season_id = s.id
      GROUP BY a.id, j.anime_id
      ORDER BY a.id;
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching anime:", err);
    res.status(500).json({ error: "Failed to fetch anime", details: err.message });
  }
});

app.get("/api/genres", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name
      FROM genres
      ORDER BY name ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching genres:", err);
    res.status(500).json({ error: "Failed to fetch genres", details: err.message });
  }
});

app.post("/api/genres", verifyAdmin, async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: "Genre name is required" });
    }

    const cleanName = String(name).trim();
    let result = await pool.query(`
      SELECT id, name
      FROM genres
      WHERE name = $1
    `, [cleanName]);

    if (result.rows.length > 0) {
      return res.status(200).json(result.rows[0]);
    }

    result = await pool.query(`
      INSERT INTO genres (name)
      VALUES ($1)
      RETURNING id, name
    `, [cleanName]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Error creating genre:", err);
    res.status(500).json({ error: "Failed to create genre", details: err.message });
  }
});

app.get("/api/seasons", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, season, year
      FROM seasons
      ORDER BY year DESC, season ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching seasons:", err);
    res.status(500).json({ error: "Failed to fetch seasons", details: err.message });
  }
});

app.post("/api/seasons", verifyAdmin, async (req, res) => {
  try {
    const { season, year } = req.body;

    if (!season || !year) {
      return res.status(400).json({ error: "Season and year are required" });
    }

    const seasonName = String(season).trim();
    const seasonYear = Number(year);

    let result = await pool.query(`
      SELECT id, season, year
      FROM seasons
      WHERE season = $1 AND year = $2
    `, [seasonName, seasonYear]);

    if (result.rows.length > 0) {
      return res.status(200).json(result.rows[0]);
    }

    result = await pool.query(`
      INSERT INTO seasons (season, year)
      VALUES ($1, $2)
      RETURNING id, season, year
    `, [seasonName, seasonYear]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Error creating season:", err);
    res.status(500).json({ error: "Failed to create season", details: err.message });
  }
});

app.use("/api/anime", createAnimeAdminRouter(pool, verifyAdmin));

app.post("/api/anime/:id/click", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(
      `UPDATE anime 
       SET click_count = click_count + 1 
       WHERE id = $1`,
      [id]
    );
    res.json({ success: true, message: "Click count updated" });
  } catch (err) {
    console.error("Error updating click count:", err);
    res.status(500).json({ error: "Failed to update click count" });
  }
});

app.get("/api/trending", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        a.id, 
        a.title, 
        a.image, 
        a.release_date,
        a.note,
        a.rating,
        a.url,
        a.total_episodes,
        a.mal_score,
        a.click_count,
        ARRAY_AGG(DISTINCT g.name) AS genres,
        ARRAY_AGG(DISTINCT CONCAT(s.season, ' ', s.year)) FILTER (WHERE s.id IS NOT NULL) AS seasons
      FROM anime a
      LEFT JOIN anime_genres ag ON a.id = ag.anime_id
      LEFT JOIN genres g ON ag.genre_id = g.id
      LEFT JOIN anime_seasons asn ON a.id = asn.anime_id
      LEFT JOIN seasons s ON asn.season_id = s.id
      GROUP BY a.id
      ORDER BY a.click_count DESC
      LIMIT 12;
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching trending anime:", err);
    res.status(500).json({ error: "Failed to fetch trending anime" });
  }
});

export { app };

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = process.env.PORT || 5000;
  app.listen(port, error => {
    if (error) {
      console.error(`Server gagal dijalankan pada port ${port}:`, error.message);
      process.exitCode = 1;
      return;
    }
    console.log(`Server running on port ${port}`);
  });
}
