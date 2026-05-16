import React from 'react'

import { useState, useEffect, useCallback, useRef } from "react";

// ── palette / tokens ──────────────────────────────────────────────────────────
const T = {
  bg: "#0d1117",
  surface: "#161b22",
  surfaceHover: "#1c2333",
  border: "#30363d",
  accent: "#2da44e",
  accentLight: "#3fb950",
  blue: "#388bfd",
  purple: "#bc8cff",
  orange: "#e3b341",
  red: "#f85149",
  textPrimary: "#e6edf3",
  textSecondary: "#8b949e",
  textMuted: "#484f58",
  badge: "#21262d",
};

// ── weight map for priority ───────────────────────────────────────────────────
const WEIGHT = { Placement: 3, Result: 2, Event: 1 };

const TYPE_COLOR = {
  Placement: T.accent,
  Result: T.blue,
  Event: T.orange,
};

const TYPE_ICON = {
  Placement: "💼",
  Result: "📊",
  Event: "📅",
};

// ── score = weight * 1e12 + timestamp_ms  (pure JS, no DB) ───────────────────
function score(n) {
  const ms = new Date(n.Timestamp).getTime();
  return (WEIGHT[n.Type] || 0) * 1e12 + ms;
}

// ── API helper ─────────────────────────────────────────────────────────────────
const API_BASE = "http://4.224.186.213/evaluation-service/notifications";

async function fetchNotifications({ limit = 20, page = 1, notification_type = "" } = {}) {
  const params = new URLSearchParams({ limit, page });
  if (notification_type) params.set("notification_type", notification_type);
  const res = await fetch(`${API_BASE}?${params}`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  const data = await res.json();
  return data.notifications || [];
}

// ── tiny MUI-like components (real MUI not loadable in artifact, so we hand-roll
//    matching MUI design language precisely) ────────────────────────────────────

const css = (styles) => Object.entries(styles).reduce((a, [k, v]) => {
  const prop = k.replace(/([A-Z])/g, "-$1").toLowerCase();
  return a + `${prop}:${v};`;
}, "");

// ── CHIP ─────────────────────────────────────────────────────────────────────
function Chip({ label, color, selected, onClick, size = "md" }) {
  const sz = size === "sm" ? { padding: "2px 8px", fontSize: 11 } : { padding: "4px 12px", fontSize: 12 };
  return (
    <button
      onClick={onClick}
      style={{
        ...sz,
        borderRadius: 16,
        border: `1px solid ${selected ? color : T.border}`,
        background: selected ? color + "22" : "transparent",
        color: selected ? color : T.textSecondary,
        cursor: "pointer",
        fontFamily: "inherit",
        fontWeight: 600,
        letterSpacing: "0.03em",
        transition: "all 0.15s",
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
      }}
    >
      {label}
    </button>
  );
}

// ── BADGE ────────────────────────────────────────────────────────────────────
function Badge({ count }) {
  if (!count) return null;
  return (
    <span style={{
      background: T.red,
      color: "#fff",
      borderRadius: 10,
      padding: "1px 6px",
      fontSize: 10,
      fontWeight: 700,
      marginLeft: 6,
    }}>{count > 99 ? "99+" : count}</span>
  );
}

// ── NOTIFICATION CARD ────────────────────────────────────────────────────────
function NotifCard({ notif, viewed, onClick, priority = false }) {
  const isNew = !viewed;
  const color = TYPE_COLOR[notif.Type] || T.textSecondary;
  const [hovered, setHovered] = useState(false);

  const ts = new Date(notif.Timestamp);
  const timeStr = ts.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const dateStr = ts.toLocaleDateString([], { month: "short", day: "numeric" });

  return (
    <div
      onClick={() => onClick(notif.ID)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? T.surfaceHover : T.surface,
        border: `1px solid ${priority ? color + "55" : isNew ? T.border + "aa" : T.border + "44"}`,
        borderLeft: `3px solid ${isNew ? color : "transparent"}`,
        borderRadius: 8,
        padding: "14px 16px",
        cursor: "pointer",
        transition: "all 0.15s",
        display: "flex",
        gap: 12,
        alignItems: "flex-start",
        position: "relative",
        opacity: viewed ? 0.7 : 1,
      }}
    >
      {/* Icon */}
      <div style={{
        width: 36,
        height: 36,
        borderRadius: "50%",
        background: color + "18",
        border: `1px solid ${color}33`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 16,
        flexShrink: 0,
      }}>
        {TYPE_ICON[notif.Type]}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{
              fontSize: 11,
              fontWeight: 700,
              color,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              background: color + "18",
              padding: "1px 6px",
              borderRadius: 4,
            }}>
              {notif.Type}
            </span>
            {priority && (
              <span style={{
                fontSize: 10,
                fontWeight: 700,
                color: T.orange,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                background: T.orange + "18",
                padding: "1px 6px",
                borderRadius: 4,
              }}>
                ⭐ Priority
              </span>
            )}
            {isNew && (
              <span style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: T.accent,
                display: "inline-block",
                boxShadow: `0 0 5px ${T.accent}`,
              }} />
            )}
          </div>
          <span style={{ fontSize: 11, color: T.textMuted, whiteSpace: "nowrap" }}>
            {dateStr} · {timeStr}
          </span>
        </div>
        <p style={{
          margin: 0,
          fontSize: 13,
          color: isNew ? T.textPrimary : T.textSecondary,
          fontWeight: isNew ? 500 : 400,
          textTransform: "capitalize",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}>
          {notif.Message.replace(/-/g, " ")}
        </p>
        <p style={{ margin: "3px 0 0", fontSize: 10, color: T.textMuted, fontFamily: "monospace" }}>
          {notif.ID.slice(0, 8)}…
        </p>
      </div>
    </div>
  );
}

// ── PRIORITY INBOX PANEL ─────────────────────────────────────────────────────
function PriorityInbox({ all, viewed, onView, topN }) {
  const sorted = [...all].sort((a, b) => score(b) - score(a)).slice(0, topN);
  if (!sorted.length) return (
    <div style={{ color: T.textMuted, textAlign: "center", padding: 32, fontSize: 13 }}>
      No notifications yet
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {sorted.map(n => (
        <NotifCard key={n.ID} notif={n} viewed={viewed.has(n.ID)} onClick={onView} priority />
      ))}
    </div>
  );
}

// ── ALL NOTIFICATIONS PAGE ───────────────────────────────────────────────────
function AllNotifications({ notifications, viewed, onView, loading, error, filter, setFilter, page, setPage, limit, setLimit, total }) {
  const types = ["", "Event", "Result", "Placement"];
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      {/* Filter bar */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
        <span style={{ fontSize: 12, color: T.textMuted, marginRight: 4 }}>Filter:</span>
        {types.map(t => (
          <Chip
            key={t || "all"}
            label={t || "All"}
            color={t ? TYPE_COLOR[t] : T.blue}
            selected={filter === t}
            onClick={() => { setFilter(t); setPage(1); }}
          />
        ))}
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: 12, color: T.textMuted }}>Per page:</span>
          {[10, 20, 50].map(l => (
            <Chip key={l} label={String(l)} color={T.purple} selected={limit === l} onClick={() => { setLimit(l); setPage(1); }} size="sm" />
          ))}
        </div>
      </div>

      {/* Cards */}
      {error && (
        <div style={{ background: T.red + "18", border: `1px solid ${T.red}44`, borderRadius: 8, padding: "12px 16px", color: T.red, fontSize: 13, marginBottom: 12 }}>
          ⚠️ {error}
        </div>
      )}
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} style={{
              height: 76, borderRadius: 8, background: T.surface,
              border: `1px solid ${T.border}33`,
              animation: "pulse 1.4s ease-in-out infinite",
              animationDelay: `${i * 0.1}s`,
            }} />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div style={{ color: T.textMuted, textAlign: "center", padding: 48, fontSize: 13 }}>
          No notifications found
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {notifications.map(n => (
            <NotifCard key={n.ID} notif={n} viewed={viewed.has(n.ID)} onClick={onView} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && notifications.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 20 }}>
          <button
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
            style={{
              ...btnStyle,
              opacity: page <= 1 ? 0.35 : 1,
              cursor: page <= 1 ? "default" : "pointer",
            }}
          >← Prev</button>
          <span style={{ fontSize: 13, color: T.textSecondary, padding: "0 8px" }}>
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
            style={{
              ...btnStyle,
              opacity: page >= totalPages ? 0.35 : 1,
              cursor: page >= totalPages ? "default" : "pointer",
            }}
          >Next →</button>
        </div>
      )}
    </div>
  );
}

const btnStyle = {
  background: T.surface,
  border: `1px solid ${T.border}`,
  borderRadius: 6,
  color: T.textSecondary,
  padding: "6px 14px",
  fontSize: 12,
  fontFamily: "inherit",
  cursor: "pointer",
  transition: "background 0.15s",
};

// ── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("priority");   // "priority" | "all"
  const [allNotifs, setAllNotifs] = useState([]); // accumulates everything fetched
  const [pageNotifs, setPageNotifs] = useState([]); // current page slice
  const [viewed, setViewed] = useState(() => new Set(JSON.parse(localStorage.getItem("viewed_ids") || "[]")));
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [topN, setTopN] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [total, setTotal] = useState(0);
  const pollingRef = useRef(null);

  // Persist viewed to localStorage
  useEffect(() => {
    localStorage.setItem("viewed_ids", JSON.stringify([...viewed]));
  }, [viewed]);

  const markViewed = useCallback((id) => {
    setViewed(prev => new Set([...prev, id]));
  }, []);

  // Fetch for All Notifications page (paginated)
  const loadPage = useCallback(async () => {
    if (tab !== "all") return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications({ limit, page, notification_type: filter });
      setPageNotifs(data);
      // Estimate total: if we got a full page, assume more
      setTotal(data.length < limit ? (page - 1) * limit + data.length : page * limit + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [tab, limit, page, filter]);

  useEffect(() => { loadPage(); }, [loadPage]);

  // Fetch all for priority inbox (no filter, large limit)
  const loadAll = useCallback(async () => {
    try {
      const data = await fetchNotifications({ limit: 100, page: 1 });
      setAllNotifs(data);
    } catch (_) {}
  }, []);

  useEffect(() => {
    loadAll();
    // Poll every 30s to keep priority inbox fresh
    pollingRef.current = setInterval(loadAll, 30000);
    return () => clearInterval(pollingRef.current);
  }, [loadAll]);

  const unreadCount = allNotifs.filter(n => !viewed.has(n.ID)).length;

  return (
    <div style={{
      minHeight: "100vh",
      background: T.bg,
      color: T.textPrimary,
      fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: ${T.bg}; }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 3px; }
      `}</style>

      {/* Header */}
      <header style={{
        borderBottom: `1px solid ${T.border}`,
        background: T.surface + "cc",
        backdropFilter: "blur(12px)",
        position: "sticky",
        top: 0,
        zIndex: 100,
        padding: "0 24px",
      }}>
        <div style={{ maxWidth: 900, margin: "0 auto", display: "flex", alignItems: "center", height: 58, gap: 20 }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: `linear-gradient(135deg, ${T.accent}, ${T.blue})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 16,
            }}>🏥</div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: "0.05em", color: T.textPrimary }}>
                AFFORDMED
              </div>
              <div style={{ fontSize: 9, color: T.textMuted, letterSpacing: "0.06em" }}>
                CAMPUS NOTIFICATIONS
              </div>
            </div>
          </div>

          {/* Spacer */}
          <div style={{ flex: 1 }} />

          {/* Tabs */}
          <nav style={{ display: "flex", gap: 4 }}>
            {[
              { id: "priority", label: "Priority Inbox" },
              { id: "all", label: "All Notifications" },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  background: tab === t.id ? T.surfaceHover : "transparent",
                  border: `1px solid ${tab === t.id ? T.border : "transparent"}`,
                  borderRadius: 6,
                  color: tab === t.id ? T.textPrimary : T.textSecondary,
                  padding: "6px 14px",
                  fontSize: 13,
                  fontFamily: "inherit",
                  fontWeight: tab === t.id ? 600 : 400,
                  cursor: "pointer",
                  transition: "all 0.15s",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {t.label}
                {t.id === "all" && <Badge count={unreadCount} />}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Body */}
      <main style={{ maxWidth: 900, margin: "0 auto", padding: "28px 24px" }}>

        {tab === "priority" ? (
          <>
            {/* Priority controls */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
              <div>
                <h1 style={{ fontSize: 20, fontWeight: 700, color: T.textPrimary }}>
                  Priority Inbox
                </h1>
                <p style={{ fontSize: 12, color: T.textMuted, marginTop: 3 }}>
                  Ranked by type weight (Placement &gt; Result &gt; Event) + recency
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 12, color: T.textMuted }}>Show top:</span>
                {[5, 10, 15, 20].map(n => (
                  <Chip key={n} label={String(n)} color={T.orange} selected={topN === n} onClick={() => setTopN(n)} size="sm" />
                ))}
              </div>
            </div>

            {/* Legend */}
            <div style={{
              display: "flex", gap: 16, marginBottom: 20, padding: "10px 14px",
              background: T.surface, borderRadius: 8, border: `1px solid ${T.border}33`,
              flexWrap: "wrap",
            }}>
              {["Placement", "Result", "Event"].map(type => (
                <div key={type} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 2, background: TYPE_COLOR[type] }} />
                  <span style={{ fontSize: 12, color: T.textSecondary }}>
                    {TYPE_ICON[type]} {type}
                  </span>
                  <span style={{
                    fontSize: 10,
                    background: TYPE_COLOR[type] + "22",
                    color: TYPE_COLOR[type],
                    padding: "0 5px",
                    borderRadius: 3,
                    fontWeight: 700,
                  }}>
                    w={WEIGHT[type]}
                  </span>
                </div>
              ))}
              <div style={{ marginLeft: "auto", fontSize: 11, color: T.textMuted }}>
                🔄 Auto-refreshes every 30s
              </div>
            </div>

            <PriorityInbox all={allNotifs} viewed={viewed} onView={markViewed} topN={topN} />
          </>
        ) : (
          <>
            <div style={{ marginBottom: 20 }}>
              <h1 style={{ fontSize: 20, fontWeight: 700, color: T.textPrimary }}>All Notifications</h1>
              <p style={{ fontSize: 12, color: T.textMuted, marginTop: 3 }}>
                Click any notification to mark as viewed •{" "}
                <span style={{ color: T.accent }}>{unreadCount} unread</span>
              </p>
            </div>
            <AllNotifications
              notifications={pageNotifs}
              viewed={viewed}
              onView={markViewed}
              loading={loading}
              error={error}
              filter={filter}
              setFilter={setFilter}
              page={page}
              setPage={setPage}
              limit={limit}
              setLimit={setLimit}
              total={total}
            />
          </>
        )}
      </main>
    </div>
  );
}
