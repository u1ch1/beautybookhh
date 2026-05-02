import { useState, useEffect, useCallback } from "react";

// ── CONFIG ────────────────────────────────────────────────────
// Адрес бэкенда берётся из .env.local → VITE_API_BASE
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3001";

const tg      = typeof window !== "undefined" && window.Telegram?.WebApp;
const TG_USER = tg?.initDataUnsafe?.user ?? { id: 999999999, first_name: "Тест", last_name: "" };

// ── ЦВЕТА (из оригинального booking_app.jsx) ─────────────────
const C = {
  bg:          "#111827",
  card:        "#1F2937",
  accent:      "#6C63FF",
  accentSoft:  "#6C63FF22",
  accentText:  "#A89DFF",
  text:        "#F9FAFB",
  textMuted:   "#9CA3AF",
  textDim:     "#6B7280",
  border:      "#374151",
  success:     "#10B981",
  successSoft: "#10B98120",
  warning:     "#F59E0B",
  danger:      "#EF4444",
  dangerSoft:  "#EF444420",
};

// ── СТИЛИ (из оригинального booking_app.jsx) ─────────────────
const S = {
  app: {
    background: C.bg,
    minHeight:  "100vh",
    fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif",
    color:      C.text,
    maxWidth:   390,
    margin:     "0 auto",
    overflowX:  "hidden",
    WebkitFontSmoothing: "antialiased",
  },
  card: {
    background:   C.card,
    borderRadius: 16,
    padding:      "16px",
    border:       `1px solid ${C.border}`,
  },
  btn: (variant = "primary", size = "md") => ({
    display:        "flex",
    alignItems:     "center",
    justifyContent: "center",
    gap:            8,
    borderRadius:   14,
    border:         "none",
    cursor:         "pointer",
    fontWeight:     600,
    fontSize:       size === "lg" ? 17 : size === "sm" ? 13 : 15,
    padding:        size === "lg" ? "16px 24px" : size === "sm" ? "8px 14px" : "13px 20px",
    transition:     "all 0.2s ease",
    ...(variant === "primary" && { background: C.accent,    color: "#fff" }),
    ...(variant === "success" && { background: C.success,   color: "#fff" }),
    ...(variant === "ghost"   && { background: "transparent", color: C.textMuted, border: `1px solid ${C.border}` }),
    ...(variant === "danger"  && { background: C.dangerSoft,  color: C.danger,    border: `1px solid ${C.danger}40` }),
  }),
  pill: (active) => ({
    padding:      "8px 16px",
    borderRadius: 50,
    fontSize:     14,
    fontWeight:   500,
    cursor:       "pointer",
    border:       active ? "none" : `1px solid ${C.border}`,
    background:   active ? C.accent    : "transparent",
    color:        active ? "#fff"      : C.textMuted,
    transition:   "all 0.2s",
    whiteSpace:   "nowrap",
  }),
};

// ── ИКОНКИ ───────────────────────────────────────────────────
const Icon = ({ name, size = 20, color = "currentColor" }) => {
  const paths = {
    scissors:      "M6 2L6 8M6 8C4.34 8 3 9.34 3 11s1.34 3 3 3 3-1.34 3-3M6 8l6 6M18 2l-6 6M12 8c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3",
    clock:         "M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zm0-14v4l3 3",
    star:          "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
    chevron_right: "M9 18l6-6-6-6",
    chevron_left:  "M15 18l-6-6 6-6",
    check:         "M20 6L9 17l-5-5",
    edit:          "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z",
    plus:          "M12 5v14M5 12h14",
    back:          "M19 12H5M12 19l-7-7 7-7",
    trash:         "M3 6h18M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2",
    link:          "M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71",
    sbp:           "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14v3M14 19h3M19 19v2M21 17h-2",
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name] || ""} />
    </svg>
  );
};

// ── КОМПОНЕНТЫ ────────────────────────────────────────────────
const Avatar = ({ name = "?", size = 44, color = C.accent }) => (
  <div style={{
    width: size, height: size, borderRadius: "50%", flexShrink: 0,
    background: color + "30", border: `2px solid ${color}50`,
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: size * 0.32, fontWeight: 700, color,
  }}>
    {name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
  </div>
);

const Badge = ({ children, color = C.accent }) => (
  <span style={{ background: color + "20", color, fontSize: 11, fontWeight: 600, padding: "3px 8px", borderRadius: 8, letterSpacing: 0.3 }}>
    {children}
  </span>
);

// Степпер — точь-в-точь из booking_app.jsx
const Stepper = ({ steps, current }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "0 24px 24px" }}>
    {steps.map((s, i) => (
      <div key={i} style={{ display: "flex", alignItems: "center", flex: i < steps.length - 1 ? 1 : 0 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <div style={{
            width: 32, height: 32, borderRadius: "50%",
            display: "flex", alignItems: "center", justifyContent: "center",
            background: i < current ? C.success : i === current ? C.accent : C.card,
            border: `2px solid ${i < current ? C.success : i === current ? C.accent : C.border}`,
            fontSize: 13, fontWeight: 600,
            color: i <= current ? "#fff" : C.textDim,
            transition: "all 0.3s",
          }}>
            {i < current ? <Icon name="check" size={14} color="#fff" /> : i + 1}
          </div>
          <span style={{ fontSize: 10, color: i === current ? C.accentText : C.textDim, fontWeight: i === current ? 600 : 400, whiteSpace: "nowrap" }}>
            {s}
          </span>
        </div>
        {i < steps.length - 1 && (
          <div style={{ flex: 1, height: 2, background: i < current ? C.success : C.border, margin: "0 6px", marginBottom: 18, transition: "background 0.3s" }} />
        )}
      </div>
    ))}
  </div>
);

const Spinner = () => (
  <div style={{ display: "flex", justifyContent: "center", padding: "48px 0" }}>
    <div style={{ width: 28, height: 28, borderRadius: "50%", border: `3px solid ${C.border}`, borderTopColor: C.accent, animation: "spin .7s linear infinite" }} />
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

const ErrBox = ({ msg }) => msg ? (
  <div style={{ ...S.card, background: C.dangerSoft, border: `1px solid ${C.danger}40`, marginBottom: 12, color: C.danger, fontSize: 13 }}>
    {msg}
  </div>
) : null;

const BackHeader = ({ onBack, title, sub }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
    <button onClick={onBack} style={{ ...S.btn("ghost", "sm"), padding: "8px" }}>
      <Icon name="back" size={18} color={C.textMuted} />
    </button>
    <div>
      <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{title}</h2>
      {sub && <p style={{ margin: 0, fontSize: 12, color: C.textMuted }}>{sub}</p>}
    </div>
  </div>
);

const MasterChip = ({ master }) => master ? (
  <div style={{ ...S.card, display: "flex", gap: 10, alignItems: "center", marginBottom: 16 }}>
    <Avatar name={master.name} size={38} color={master.color || C.accent} />
    <div>
      <div style={{ fontWeight: 600, fontSize: 14 }}>{master.name}</div>
      <div style={{ fontSize: 12, color: C.textMuted }}>{master.specialty}</div>
    </div>
  </div>
) : null;

// ── КОНСТАНТЫ ─────────────────────────────────────────────────
const MONTHS     = ["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];
const MONTHS_GEN = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
const DAYS_SHORT = ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"];
const ALL_SLOTS  = ["09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00","19:00"];
const today      = new Date();
const fmt        = n => Number(n).toLocaleString("ru-RU");

// ── API ───────────────────────────────────────────────────────
const api = {
  get:   path      => fetch(`${API_BASE}${path}`).then(r => r.json()),
  post:  (path, b) => fetch(`${API_BASE}${path}`, { method: "POST",  headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(r => r.json()),
  patch: (path, b) => fetch(`${API_BASE}${path}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(r => r.json()),
  del:   path      => fetch(`${API_BASE}${path}`, { method: "DELETE" }).then(r => r.json()),
};

// ══════════════════════════════════════════════════════════════
// ГЛАВНАЯ
// ══════════════════════════════════════════════════════════════
function HomePage({ onRole }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 20px 40px" }}>
      <div style={{ width: 72, height: 72, borderRadius: 20, background: C.accentSoft, border: `2px solid ${C.accent}40`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 24 }}>
        <Icon name="scissors" size={32} color={C.accent} />
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8, textAlign: "center", letterSpacing: -0.5 }}>BeautyBook</h1>
      <p style={{ color: C.textMuted, fontSize: 15, textAlign: "center", margin: "0 0 48px", lineHeight: 1.5 }}>
        Запись к мастерам красоты<br />прямо в Telegram
      </p>

      <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
        <button onClick={() => onRole("client")} style={{
          ...S.btn("primary", "lg"), width: "100%", flexDirection: "column", gap: 4, padding: "20px 24px",
          background: `linear-gradient(135deg, ${C.accent}, #9333EA)`,
        }}>
          <span style={{ fontSize: 17, fontWeight: 700 }}>Я клиент</span>
          <span style={{ fontSize: 13, fontWeight: 400, opacity: 0.85 }}>Найти мастера и записаться</span>
        </button>
        <button onClick={() => onRole("master")} style={{ ...S.btn("ghost", "lg"), width: "100%", flexDirection: "column", gap: 4, padding: "20px 24px" }}>
          <span style={{ fontSize: 17, fontWeight: 700, color: C.text }}>Я мастер</span>
          <span style={{ fontSize: 13, fontWeight: 400 }}>Управлять услугами и записями</span>
        </button>
      </div>
      <p style={{ marginTop: 24, fontSize: 12, color: C.textDim }}>Привет, {TG_USER.first_name} 👋</p>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// КАБИНЕТ МАСТЕРА
// ══════════════════════════════════════════════════════════════
function MasterDashboard({ onBack }) {
  const [tab,      setTab]      = useState("services");
  const [master,   setMaster]   = useState(null);
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [err,      setErr]      = useState("");
  const [editId,   setEditId]   = useState(null);
  const [editVal,  setEditVal]  = useState("");
  const [showAdd,  setShowAdd]  = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [newSvc,   setNewSvc]   = useState({ name: "", duration: 60, price: "", prepay: "" });

  useEffect(() => {
    (async () => {
      setLoading(true);
      const r = await api.get(`/api/masters/${TG_USER.id}`);
      if (r.ok) {
        setMaster(r.data);
        const [sr, br] = await Promise.all([
          api.get(`/api/masters/${r.data.id}/services`),
          api.get(`/api/masters/${r.data.id}/bookings`),
        ]);
        if (sr.ok) setServices(sr.data);
        if (br.ok) setBookings(br.data);
      }
      setLoading(false);
    })();
  }, []);

  const register = async () => {
    setSaving(true);
    const r = await api.post("/api/masters", {
      tg_id: TG_USER.id,
      name:  `${TG_USER.first_name} ${TG_USER.last_name || ""}`.trim(),
    });
    if (r.ok) setMaster(r.data);
    setSaving(false);
  };

  const savePrepay = async (id) => {
    const v = parseInt(editVal);
    if (isNaN(v) || v < 0) return;
    const r = await api.patch(`/api/services/${id}/prepay`, { prepay: v });
    if (r.ok) { setServices(services.map(s => s.id === id ? r.data : s)); setEditId(null); }
  };

  const deleteSvc = async (id) => {
    await api.del(`/api/services/${id}`);
    setServices(services.filter(s => s.id !== id));
  };

  const addSvc = async () => {
    if (!newSvc.name || !newSvc.price || !master) return;
    setSaving(true);
    const r = await api.post("/api/services", {
      master_id: master.id,
      name:      newSvc.name,
      duration:  parseInt(newSvc.duration) || 60,
      price:     parseInt(newSvc.price),
      prepay:    parseInt(newSvc.prepay) || 0,
    });
    if (r.ok) {
      setServices([...services, r.data]);
      setShowAdd(false);
      setNewSvc({ name: "", duration: 60, price: "", prepay: "" });
    } else setErr(r.error);
    setSaving(false);
  };

  const Field = ({ label, field, type = "text" }) => (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 5 }}>{label}</div>
      <input type={type} value={newSvc[field]} onChange={e => setNewSvc({ ...newSvc, [field]: e.target.value })}
        style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 13px", color: C.text, fontSize: 14, boxSizing: "border-box", outline: "none" }} />
    </div>
  );

  if (loading) return <div style={{ padding: 20 }}><BackHeader onBack={onBack} title="Кабинет мастера" /><Spinner /></div>;

  if (!master) return (
    <div style={{ padding: "20px 16px" }}>
      <BackHeader onBack={onBack} title="Регистрация" />
      <div style={{ ...S.card, marginTop: 20, textAlign: "center" }}>
        <p style={{ fontSize: 15, marginBottom: 6 }}>Профиль не найден</p>
        <p style={{ fontSize: 13, color: C.textMuted, marginBottom: 20 }}>Создать профиль мастера?</p>
        <button disabled={saving} onClick={register} style={{ ...S.btn("primary"), width: "100%", padding: "13px" }}>
          {saving ? "Создаём..." : "Создать профиль"}
        </button>
      </div>
    </div>
  );

  const todayCount = bookings.filter(b => b.book_date?.startsWith(today.toISOString().split("T")[0])).length;

  return (
    <div style={{ padding: "20px 16px 100px" }}>
      <BackHeader onBack={onBack} title="Кабинет мастера" sub={master.name} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 20 }}>
        {[[bookings.length, "Записей"], [todayCount, "Сегодня"], [services.length, "Услуг"]].map(([v, l]) => (
          <div key={l} style={{ ...S.card, padding: "12px", textAlign: "center" }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: C.accentText }}>{v}</div>
            <div style={{ fontSize: 10, color: C.textDim, marginTop: 2 }}>{l}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20, overflowX: "auto", paddingBottom: 2 }}>
        {[["services", "Услуги"], ["bookings", "Записи"], ["profile", "Профиль"]].map(([k, v]) => (
          <button key={k} onClick={() => setTab(k)} style={S.pill(tab === k)}>{v}</button>
        ))}
      </div>

      <ErrBox msg={err} />

      {tab === "services" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {services.map(svc => (
            <div key={svc.id} style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{svc.name}</div>
                  <div style={{ fontSize: 12, color: C.textMuted, marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
                    <Icon name="clock" size={11} color={C.textDim} />{svc.duration} мин
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{fmt(svc.price)} ₽</div>
                  <div style={{ fontSize: 11, color: C.textDim }}>полная цена</div>
                </div>
              </div>
              <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 11, color: C.textDim, marginBottom: 3 }}>Предоплата</div>
                  {editId === svc.id ? (
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="number" autoFocus defaultValue={svc.prepay}
                        onChange={e => setEditVal(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && savePrepay(svc.id)}
                        style={{ width: 90, background: C.bg, border: `1.5px solid ${C.accent}`, borderRadius: 8, padding: "6px 10px", color: C.text, fontSize: 14, outline: "none" }} />
                      <span style={{ fontSize: 13, color: C.textMuted }}>₽</span>
                      <button onClick={() => savePrepay(svc.id)} style={{ ...S.btn("primary", "sm") }}>OK</button>
                    </div>
                  ) : (
                    <div style={{ fontSize: 16, fontWeight: 700, color: C.accentText }}>{fmt(svc.prepay)} ₽</div>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => { setEditId(svc.id); setEditVal(String(svc.prepay)); }} style={{ ...S.btn("ghost", "sm"), padding: "8px" }}>
                    <Icon name="edit" size={15} color={C.textMuted} />
                  </button>
                  <button onClick={() => deleteSvc(svc.id)} style={{ ...S.btn("danger", "sm"), padding: "8px" }}>
                    <Icon name="trash" size={15} color={C.danger} />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {showAdd ? (
            <div style={S.card}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>Новая услуга</div>
              <Field label="Название" field="name" />
              <Field label="Полная цена (₽)" field="price" type="number" />
              <Field label="Предоплата (₽)" field="prepay" type="number" />
              <Field label="Длительность (мин)" field="duration" type="number" />
              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <button onClick={() => setShowAdd(false)} style={{ ...S.btn("ghost"), flex: 1, padding: "12px" }}>Отмена</button>
                <button onClick={addSvc} disabled={saving} style={{ ...S.btn("primary"), flex: 1, padding: "12px" }}>
                  {saving ? "..." : "Добавить"}
                </button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowAdd(true)} style={{ ...S.btn("ghost"), width: "100%", padding: "14px", border: `1.5px dashed ${C.border}` }}>
              <Icon name="plus" size={16} color={C.textMuted} /><span>Добавить услугу</span>
            </button>
          )}
        </div>
      )}

      {tab === "bookings" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {bookings.length === 0 && <div style={{ textAlign: "center", color: C.textMuted, padding: "48px 0", fontSize: 14 }}>Записей пока нет</div>}
          {bookings.map(b => {
            const d  = new Date(b.book_date);
            const sc = { pending: C.warning, confirmed: C.success, cancelled: C.danger, completed: C.textDim }[b.status] || C.textMuted;
            const sl = { pending: "Предоплата", confirmed: "Подтверждено", cancelled: "Отменено", completed: "Завершено" }[b.status] || b.status;
            return (
              <div key={b.id} style={{ ...S.card, display: "flex", gap: 12, alignItems: "center" }}>
                <div style={{ minWidth: 52, textAlign: "center", background: C.bg, borderRadius: 10, padding: "8px 6px" }}>
                  <div style={{ fontSize: 10, color: C.textDim }}>{d.getDate()} {MONTHS_GEN[d.getMonth()]}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: C.accentText }}>{b.book_time?.slice(0, 5)}</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{b.client_name || `Клиент #${b.client_tg_id}`}</div>
                  <div style={{ fontSize: 12, color: C.textMuted }}>{b.service_name}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                  <Badge color={sc}>{sl}</Badge>
                  <span style={{ fontSize: 12, color: C.textDim }}>{fmt(b.prepay_paid)} ₽</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === "profile" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={S.card}>
            <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 16 }}>
              <Avatar name={master.name} size={56} color={master.color || C.accent} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 17 }}>{master.name}</div>
                <div style={{ fontSize: 13, color: C.textMuted }}>{master.specialty || "Специализация не указана"}</div>
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <Badge color={C.warning}><Icon name="star" size={10} color={C.warning} /> {master.rating}</Badge>
                  <span style={{ fontSize: 12, color: C.textDim }}>{master.reviews} отзывов</span>
                </div>
              </div>
            </div>
            <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14 }}>
              <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 6 }}>Ссылка для клиентов</div>
              <div style={{ background: C.bg, borderRadius: 10, padding: "10px 12px", fontSize: 12, color: C.accentText, fontFamily: "monospace", wordBreak: "break-all" }}>
                t.me/your_bot?start={master.id.slice(0, 8)}
              </div>
            </div>
          </div>
          <div style={{ ...S.card, background: C.accentSoft, border: `1px solid ${C.accent}30` }}>
            <p style={{ fontSize: 13, color: C.accentText, margin: 0, lineHeight: 1.6 }}>
              Отправь ссылку клиенту — он попадёт прямо на твою страницу записи.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// ПОТОК КЛИЕНТА
// ══════════════════════════════════════════════════════════════
function ClientFlow({ onBack }) {
  const STEPS = ["Мастер", "Услуга", "Дата", "Оплата"];

  const [step,    setStep]    = useState(0);
  const [masters, setMasters] = useState([]);
  const [master,  setMaster]  = useState(null);
  const [services,setSvc]     = useState([]);
  const [service, setService] = useState(null);
  const [month,   setMonth]   = useState(today.getMonth());
  const [year,    setYear]    = useState(today.getFullYear());
  const [day,     setDay]     = useState(null);
  const [busy,    setBusy]    = useState([]);
  const [time,    setTime]    = useState(null);
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState(null);
  const [err,     setErr]     = useState("");
  const [search,  setSearch]  = useState("");

  useEffect(() => {
    api.get("/api/masters").then(r => { if (r.ok) setMasters(r.data); });
  }, []);

  const pickMaster = async (m) => {
    setMaster(m); setLoading(true);
    const r = await api.get(`/api/masters/${m.id}/services`);
    if (r.ok) setSvc(r.data);
    setLoading(false); setStep(1);
  };

  const searchMaster = async () => {
    if (!search.trim()) return;
    setLoading(true); setErr("");
    const r = await api.get(`/api/masters/${search.trim()}`);
    if (r.ok) pickMaster(r.data); else setErr("Мастер не найден");
    setLoading(false);
  };

  const pickDay = useCallback(async (d) => {
    setDay(d); setTime(null);
    if (!master) return;
    const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const r  = await api.get(`/api/masters/${master.id}/slots?date=${ds}`);
    if (r.ok) setBusy(r.data.busy);
  }, [master, month, year]);

  const confirm = async () => {
    if (!master || !service || !day || !time) return;
    setLoading(true); setErr("");
    const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const r  = await api.post("/api/bookings", {
      master_id:    master.id,
      service_id:   service.id,
      client_tg_id: TG_USER.id,
      client_name:  `${TG_USER.first_name} ${TG_USER.last_name || ""}`.trim(),
      book_date:    ds,
      book_time:    time,
    });
    if (r.ok) { setBooking(r.data); setStep(4); }
    else setErr(r.error);
    setLoading(false);
  };

  const goBack = () => step === 0 ? onBack() : setStep(s => s - 1);

  const firstDow    = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonth   = () => month === 0 ? (setMonth(11), setYear(y => y - 1)) : setMonth(m => m - 1);
  const nextMonth   = () => month === 11 ? (setMonth(0), setYear(y => y + 1)) : setMonth(m => m + 1);
  const isPast      = d => new Date(year, month, d) < new Date(today.getFullYear(), today.getMonth(), today.getDate());

  return (
    <div style={{ padding: "20px 16px 100px" }}>
      <BackHeader onBack={goBack} title="Запись" />
      {step < 4 && <Stepper steps={STEPS} current={step} />}
      <ErrBox msg={err} />

      {/* ШАГ 0 — Выбор мастера */}
      {step === 0 && (
        <>
          <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
            <input placeholder="ID мастера или ссылка"
              value={search} onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === "Enter" && searchMaster()}
              style={{ flex: 1, background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: "12px 14px", color: C.text, fontSize: 14, outline: "none" }} />
            <button onClick={searchMaster} style={{ ...S.btn("primary"), padding: "12px 18px" }}>Найти</button>
          </div>
          {loading ? <Spinner /> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {masters.map(m => (
                <button key={m.id} onClick={() => pickMaster(m)} style={{ ...S.card, cursor: "pointer", textAlign: "left" }}>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <Avatar name={m.name} size={50} color={m.color || C.accent} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{m.name}</div>
                      <div style={{ fontSize: 13, color: C.textMuted }}>{m.specialty}</div>
                      <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                        <Badge color={C.warning}><Icon name="star" size={10} color={C.warning} /> {m.rating}</Badge>
                        {m.location && <span style={{ fontSize: 11, color: C.textDim }}>{m.location}</span>}
                      </div>
                    </div>
                    <Icon name="chevron_right" size={18} color={C.textDim} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* ШАГ 1 — Услуга */}
      {step === 1 && (
        <>
          <MasterChip master={master} />
          {loading ? <Spinner /> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {services.map(s => (
                <button key={s.id} onClick={() => { setService(s); setStep(2); }}
                  style={{ ...S.card, cursor: "pointer", textAlign: "left",
                    border:     `1px solid ${service?.id === s.id ? C.accent : C.border}`,
                    background: service?.id === s.id ? C.accentSoft : C.card,
                  }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{s.name}</div>
                      <div style={{ fontSize: 12, color: C.textMuted, marginTop: 3, display: "flex", gap: 4, alignItems: "center" }}>
                        <Icon name="clock" size={11} color={C.textDim} />{s.duration} мин
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 16, fontWeight: 700 }}>{fmt(s.price)} ₽</div>
                      <div style={{ fontSize: 12, color: C.accentText }}>предоплата {fmt(s.prepay)} ₽</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* ШАГ 2 — Дата и время */}
      {step === 2 && (
        <>
          <div style={{ ...S.card, marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <button onClick={prevMonth} style={{ ...S.btn("ghost", "sm"), padding: "6px 8px" }}>
                <Icon name="chevron_left" size={16} color={C.textMuted} />
              </button>
              <span style={{ fontWeight: 600, fontSize: 15 }}>{MONTHS[month]} {year}</span>
              <button onClick={nextMonth} style={{ ...S.btn("ghost", "sm"), padding: "6px 8px" }}>
                <Icon name="chevron_right" size={16} color={C.textMuted} />
              </button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginBottom: 6 }}>
              {DAYS_SHORT.map(d => <div key={d} style={{ textAlign: "center", fontSize: 11, color: C.textDim, padding: "4px 0", fontWeight: 600 }}>{d}</div>)}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
              {Array(firstDow).fill(null).map((_, i) => <div key={"e" + i} />)}
              {Array(daysInMonth).fill(null).map((_, i) => {
                const d = i + 1;
                const sel     = day === d;
                const past    = isPast(d);
                const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                return (
                  <button key={d} disabled={past} onClick={() => pickDay(d)} style={{
                    aspectRatio: "1", borderRadius: 10, border: "none",
                    cursor:     past ? "default" : "pointer",
                    fontSize:   13, fontWeight: sel ? 700 : isToday ? 600 : 400,
                    background: sel ? C.accent : isToday ? C.accentSoft : "transparent",
                    color:      sel ? "#fff"   : past ? C.textDim : C.text,
                    display:    "flex", alignItems: "center", justifyContent: "center",
                  }}>{d}</button>
                );
              })}
            </div>
          </div>

          {day && (
            <div style={S.card}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Доступное время</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {ALL_SLOTS.map(t => {
                  const isBusy = busy.includes(t);
                  const active = time === t;
                  return (
                    <button key={t} disabled={isBusy} onClick={() => setTime(t)} style={{
                      ...S.pill(active),
                      opacity:        isBusy ? 0.35 : 1,
                      cursor:         isBusy ? "not-allowed" : "pointer",
                      textDecoration: isBusy ? "line-through" : "none",
                    }}>{t}</button>
                  );
                })}
              </div>
            </div>
          )}

          {day && time && (
            <button onClick={() => setStep(3)} style={{ ...S.btn("primary"), width: "100%", marginTop: 16, padding: "15px" }}>
              Продолжить
            </button>
          )}
        </>
      )}

      {/* ШАГ 3 — Оплата */}
      {step === 3 && service && master && (
        <>
          <MasterChip master={master} />
          <div style={{ ...S.card, marginBottom: 12 }}>
            <div style={{ fontSize: 13, color: C.textMuted, marginBottom: 14, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>Детали записи</div>
            {[
              ["Мастер",       master.name],
              ["Услуга",       service.name],
              ["Дата",        `${day} ${MONTHS_GEN[month]} ${year}`],
              ["Время",        time],
              ["Длительность",`${service.duration} мин`],
              ["Стоимость",   `${fmt(service.price)} ₽`],
            ].map(([l, v]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 14, color: C.textMuted }}>{l}</span>
                <span style={{ fontSize: 14, fontWeight: 500 }}>{v}</span>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0 0" }}>
              <span style={{ fontSize: 15, fontWeight: 700 }}>Предоплата</span>
              <span style={{ fontSize: 18, fontWeight: 700, color: C.accentText }}>{fmt(service.prepay)} ₽</span>
            </div>
          </div>
          <div style={{ ...S.card, background: C.accentSoft, border: `1px solid ${C.accent}30`, marginBottom: 20 }}>
            <div style={{ fontSize: 13, color: C.accentText, lineHeight: 1.6 }}>
              Предоплата фиксирует время. Мастер может изменить её размер. Остаток оплачивается при визите.
            </div>
          </div>
          <button disabled={loading} onClick={confirm} style={{
            ...S.btn("success"), width: "100%", padding: "16px",
            background: "linear-gradient(135deg, #10B981, #059669)", gap: 10,
          }}>
            <Icon name="sbp" size={18} color="#fff" />
            {loading ? "Оформляем..." : `Оплатить ${fmt(service.prepay)} ₽ по СБП`}
          </button>
        </>
      )}

      {/* ШАГ 4 — Готово */}
      {step === 4 && booking && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 24, textAlign: "center" }}>
          <div style={{ width: 72, height: 72, borderRadius: "50%", background: C.successSoft, border: `2px solid ${C.success}40`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
            <Icon name="check" size={32} color={C.success} />
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Запись оформлена!</h2>
          <p style={{ color: C.textMuted, fontSize: 15, marginBottom: 28, lineHeight: 1.6 }}>
            Предоплата принята.<br />Ждём тебя у {master?.name}!
          </p>
          <div style={{ ...S.card, width: "100%", marginBottom: 24 }}>
            {[
              ["Услуга",   service?.name],
              ["Дата",    `${day} ${MONTHS_GEN[month]}`],
              ["Время",    time],
              ["Оплачено", `${fmt(service?.prepay)} ₽`],
              ["Номер",    booking.id.slice(0, 8).toUpperCase()],
            ].map(([l, v]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 13, color: C.textMuted }}>{l}</span>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
          <button onClick={onBack} style={{ ...S.btn("ghost"), width: "100%", padding: "14px" }}>На главную</button>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// ROOT
// ══════════════════════════════════════════════════════════════
export default function App() {
  const [screen, setScreen] = useState("home");
  useEffect(() => { if (tg) { tg.ready(); tg.expand(); } }, []);
  return (
    <div style={S.app}>
      {screen === "home"   && <HomePage        onRole={r => setScreen(r)} />}
      {screen === "master" && <MasterDashboard onBack={() => setScreen("home")} />}
      {screen === "client" && <ClientFlow      onBack={() => setScreen("home")} />}
    </div>
  );
}
