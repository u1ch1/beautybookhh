/**
 * BeautyBook — Express + PostgreSQL Backend
 * Windows 11 / Node.js 20+
 *
 * npm install express pg cors dotenv
 * node server.js
 */

import express from "express";
import cors    from "cors";
import pg      from "pg";
import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { Pool } = pg;
const app  = express();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.use(cors({ origin: "*" }));
app.use(express.json());

// Раздача статических файлов фронтенда (production)
app.use(express.static(path.join(__dirname, "..", "frontend", "dist")));

// ── DB SCHEMA ────────────────────────────────────────────────
async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS masters (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      tg_id      BIGINT UNIQUE NOT NULL,
      name       TEXT NOT NULL,
      specialty  TEXT,
      location   TEXT,
      bio        TEXT,
      rating     NUMERIC(3,2) DEFAULT 5.0,
      reviews    INT DEFAULT 0,
      color      TEXT DEFAULT '#818CF8',
      is_active  BOOLEAN DEFAULT true,
      created_at TIMESTAMPTZ DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS services (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      master_id  UUID REFERENCES masters(id) ON DELETE CASCADE,
      name       TEXT NOT NULL,
      duration   INT NOT NULL,
      price      INT NOT NULL,
      prepay     INT NOT NULL DEFAULT 0,
      is_active  BOOLEAN DEFAULT true,
      created_at TIMESTAMPTZ DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS blocked_slots (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      master_id  UUID REFERENCES masters(id) ON DELETE CASCADE,
      slot_date  DATE NOT NULL,
      slot_time  TIME NOT NULL,
      UNIQUE(master_id, slot_date, slot_time)
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      master_id    UUID REFERENCES masters(id),
      service_id   UUID REFERENCES services(id),
      client_tg_id BIGINT NOT NULL,
      client_name  TEXT,
      book_date    DATE NOT NULL,
      book_time    TIME NOT NULL,
      total_price  INT NOT NULL,
      prepay_paid  INT NOT NULL,
      status       TEXT DEFAULT 'pending'
                   CHECK (status IN ('pending','confirmed','cancelled','completed')),
      created_at   TIMESTAMPTZ DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_svc_master ON services(master_id);
    CREATE INDEX IF NOT EXISTS idx_bkg_master ON bookings(master_id);
    CREATE INDEX IF NOT EXISTS idx_bkg_client ON bookings(client_tg_id);
    CREATE INDEX IF NOT EXISTS idx_blk_master ON blocked_slots(master_id, slot_date);
  `);
  console.log("✅  DB schema ready");
}

// ── HELPERS ──────────────────────────────────────────────────
const ok = (res, data)          => res.json({ ok: true,  data });
const er = (res, msg, code=400) => res.status(code).json({ ok: false, error: msg });
const q  = (sql, p)             => pool.query(sql, p);

// ── MASTERS ──────────────────────────────────────────────────

// Все активные мастера
app.get("/api/masters", async (req, res) => {
  try {
    const { rows } = await q(`SELECT * FROM masters WHERE is_active = true ORDER BY name`);
    ok(res, rows);
  } catch (e) { er(res, e.message, 500); }
});

// Профиль мастера по uuid или tg_id
app.get("/api/masters/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const isUUID = /^[0-9a-f-]{36}$/i.test(id);
    const { rows } = await q(
      isUUID
        ? `SELECT * FROM masters WHERE id = $1`
        : `SELECT * FROM masters WHERE tg_id = $1`,
      [id]
    );
    if (!rows[0]) return er(res, "Мастер не найден", 404);
    ok(res, rows[0]);
  } catch (e) { er(res, e.message, 500); }
});

// Создать / обновить мастера (по tg_id — upsert)
app.post("/api/masters", async (req, res) => {
  try {
    const { tg_id, name, specialty, location, bio, color } = req.body;
    if (!tg_id || !name) return er(res, "tg_id и name обязательны");
    const { rows } = await q(`
      INSERT INTO masters (tg_id, name, specialty, location, bio, color)
      VALUES ($1,$2,$3,$4,$5,$6)
      ON CONFLICT (tg_id) DO UPDATE SET
        name      = EXCLUDED.name,
        specialty = COALESCE(EXCLUDED.specialty, masters.specialty),
        location  = COALESCE(EXCLUDED.location,  masters.location),
        bio       = COALESCE(EXCLUDED.bio,        masters.bio),
        color     = COALESCE(EXCLUDED.color,      masters.color)
      RETURNING *
    `, [tg_id, name, specialty, location, bio, color || "#818CF8"]);
    ok(res, rows[0]);
  } catch (e) { er(res, e.message, 500); }
});

// ── SERVICES ─────────────────────────────────────────────────

// Услуги мастера
app.get("/api/masters/:masterId/services", async (req, res) => {
  try {
    const { rows } = await q(
      `SELECT * FROM services WHERE master_id=$1 AND is_active=true ORDER BY created_at`,
      [req.params.masterId]
    );
    ok(res, rows);
  } catch (e) { er(res, e.message, 500); }
});

// Добавить услугу
app.post("/api/services", async (req, res) => {
  try {
    const { master_id, name, duration, price, prepay } = req.body;
    if (!master_id || !name || !duration || !price) return er(res, "Поля обязательны");
    const { rows } = await q(
      `INSERT INTO services (master_id,name,duration,price,prepay)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [master_id, name, duration, price, prepay || 0]
    );
    ok(res, rows[0]);
  } catch (e) { er(res, e.message, 500); }
});

// Изменить предоплату услуги (мастер)
app.patch("/api/services/:id/prepay", async (req, res) => {
  try {
    const { prepay } = req.body;
    if (prepay === undefined || prepay < 0) return er(res, "Некорректная сумма");
    const { rows } = await q(
      `UPDATE services SET prepay=$1 WHERE id=$2 RETURNING *`,
      [prepay, req.params.id]
    );
    if (!rows[0]) return er(res, "Услуга не найдена", 404);
    ok(res, rows[0]);
  } catch (e) { er(res, e.message, 500); }
});

// Удалить услугу (soft delete)
app.delete("/api/services/:id", async (req, res) => {
  try {
    await q(`UPDATE services SET is_active=false WHERE id=$1`, [req.params.id]);
    ok(res, { deleted: true });
  } catch (e) { er(res, e.message, 500); }
});

// ── SLOTS ────────────────────────────────────────────────────

// Занятые слоты на дату (заблокированные + уже забронированные)
app.get("/api/masters/:masterId/slots", async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return er(res, "date required");
    const [{ rows: blocked }, { rows: booked }] = await Promise.all([
      q(`SELECT slot_time FROM blocked_slots WHERE master_id=$1 AND slot_date=$2`, [req.params.masterId, date]),
      q(`SELECT book_time FROM bookings      WHERE master_id=$1 AND book_date=$2 AND status<>'cancelled'`, [req.params.masterId, date]),
    ]);
    const busy = [
      ...blocked.map(r => r.slot_time.slice(0,5)),
      ...booked .map(r => r.book_time.slice(0,5)),
    ];
    ok(res, { date, busy });
  } catch (e) { er(res, e.message, 500); }
});

// Заблокировать слот (мастер)
app.post("/api/masters/:masterId/slots/block", async (req, res) => {
  try {
    const { date, time } = req.body;
    await q(
      `INSERT INTO blocked_slots (master_id,slot_date,slot_time) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`,
      [req.params.masterId, date, time]
    );
    ok(res, { blocked: true });
  } catch (e) { er(res, e.message, 500); }
});

// ── BOOKINGS ─────────────────────────────────────────────────

// Записи мастера
app.get("/api/masters/:masterId/bookings", async (req, res) => {
  try {
    const { rows } = await q(`
      SELECT b.*, s.name AS service_name
      FROM bookings b
      LEFT JOIN services s ON b.service_id = s.id
      WHERE b.master_id = $1
      ORDER BY b.book_date DESC, b.book_time DESC
    `, [req.params.masterId]);
    ok(res, rows);
  } catch (e) { er(res, e.message, 500); }
});

// Создать запись (клиент)
app.post("/api/bookings", async (req, res) => {
  try {
    const { master_id, service_id, client_tg_id, client_name, book_date, book_time } = req.body;
    if (!master_id || !service_id || !client_tg_id || !book_date || !book_time)
      return er(res, "Обязательные поля не заполнены");

    // Проверяем что слот свободен
    const { rows: busy } = await q(`
      SELECT 1 FROM bookings
      WHERE master_id=$1 AND book_date=$2 AND book_time=$3 AND status<>'cancelled'
      UNION
      SELECT 1 FROM blocked_slots
      WHERE master_id=$1 AND slot_date=$2 AND slot_time=$3
    `, [master_id, book_date, book_time]);
    if (busy.length) return er(res, "Этот слот уже занят");

    // Получаем цены из услуги
    const { rows: svc } = await q(`SELECT price, prepay FROM services WHERE id=$1`, [service_id]);
    if (!svc[0]) return er(res, "Услуга не найдена", 404);

    const { rows } = await q(`
      INSERT INTO bookings
        (master_id, service_id, client_tg_id, client_name, book_date, book_time, total_price, prepay_paid)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      RETURNING *
    `, [master_id, service_id, client_tg_id, client_name, book_date, book_time, svc[0].price, svc[0].prepay]);
    ok(res, rows[0]);
  } catch (e) { er(res, e.message, 500); }
});

// Сменить статус записи
app.patch("/api/bookings/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    const valid = ["pending","confirmed","cancelled","completed"];
    if (!valid.includes(status)) return er(res, "Неверный статус");
    const { rows } = await q(
      `UPDATE bookings SET status=$1 WHERE id=$2 RETURNING *`,
      [status, req.params.id]
    );
    if (!rows[0]) return er(res, "Запись не найдена", 404);
    ok(res, rows[0]);
  } catch (e) { er(res, e.message, 500); }
});

// ── SPA FALLBACK ───────────────────────────────────────────────
// Все не-API запросы → index.html (React Router)
app.get(/.*/, (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(__dirname, "..", "frontend", "dist", "index.html"));
});

// ── START ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
initDB().then(() => {
  app.listen(PORT, () => console.log(`🚀  API ready → http://localhost:${PORT}`));
});
