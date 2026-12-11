import { useMemo, useState } from "react";
import { useNotifications } from "../context/NotificationContext";

const dateLabel = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) + " • " + date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
};

export default function NotificationPopover({ role = "ADMIN", onCloseSearch }) {
  const [filter, setFilter] = useState("TOUTES");
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();

  const sorted = useMemo(() => notifications.slice().sort((a, b) => new Date(b.dateEnvoi || 0) - new Date(a.dateEnvoi || 0)), [notifications]);
  const visible = sorted.filter((item) => filter === "NON_LUES" ? item.lu !== "O" : filter === "LUES" ? item.lu === "O" : true);
  const admin = role === "ADMIN";
  const headerTitle = admin ? "Notifications - Administrateur" : "Notifications - Locataire";

  const markItemRead = async (item) => {
    if (item.lu !== "O") await markRead(item.idNotification);
  };

  return (
    <div
      role="dialog"
      aria-label="Centre des notifications"
      style={{ position: "absolute", right: 0, top: "calc(100% + 12px)", zIndex: 10030, width: admin ? 430 : 390, maxWidth: "calc(100vw - 32px)", maxHeight: 560, overflow: "hidden", background: "#ffffff", border: "1px solid #dfe7e5", borderRadius: 8, boxShadow: "0 18px 45px rgba(15, 23, 42, 0.16)" }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 16px", borderBottom: "1px solid #edf2f1" }}>
        <strong style={{ color: "#0f172a", fontSize: 13 }}>{headerTitle}</strong>
        <button type="button" onClick={markAllRead} disabled={!unreadCount} style={{ border: 0, background: unreadCount ? "#edfafa" : "#f1f5f4", color: unreadCount ? "#147d80" : "#94a3b8", borderRadius: 999, padding: "5px 9px", fontSize: 10, cursor: unreadCount ? "pointer" : "default" }}>{unreadCount} non lue{unreadCount > 1 ? "s" : ""}</button>
      </div>

      <div style={{ display: "flex", gap: 6, padding: "10px 16px 8px" }}>
        {[["TOUTES", "Toutes"], ["NON_LUES", "Non lues"], ["LUES", "Lues"]].map(([value, label]) => (
          <button key={value} type="button" onClick={() => setFilter(value)} style={{ border: 0, background: filter === value ? "#edfafa" : "transparent", color: filter === value ? "#147d80" : "#64748b", borderRadius: 999, padding: "6px 10px", fontSize: 11, cursor: "pointer" }}>{label}</button>
        ))}
      </div>

      <div style={{ maxHeight: 430, overflowY: "auto", padding: "0 10px 10px", display: "grid", gap: 7 }}>
        {visible.length ? visible.map((item) => {
          const unread = item.lu !== "O";
          return (
            <button
              key={item.idNotification}
              type="button"
              onClick={() => markItemRead(item)}
              style={{ position: "relative", width: "100%", textAlign: "left", border: "1px solid #edf2f1", borderLeft: `3px solid ${unread ? "#ef4444" : "#dbe4e3"}`, borderRadius: 7, background: unread ? "#ffffff" : "#f8fafc", padding: admin ? "11px 30px 10px 12px" : "12px 32px 11px 14px", cursor: "pointer" }}
            >
              {unread && <span style={{ position: "absolute", right: 10, top: 13, width: 8, height: 8, borderRadius: "50%", background: "#ef4444", boxShadow: "0 0 0 3px rgba(239,68,68,.12)" }} />}
              <strong style={{ display: "block", color: "#1e293b", fontSize: 12, marginBottom: 4 }}>{item.titre || "Notification"}</strong>
              <span style={{ display: "block", color: "#64748b", fontSize: 11, lineHeight: 1.45 }}>{item.message || "Aucun détail disponible."}</span>
              <span style={{ display: "block", color: "#94a3b8", fontSize: 9, marginTop: 7 }}>{dateLabel(item.dateEnvoi)}</span>
            </button>
          );
        }) : <div style={{ padding: 24, textAlign: "center", color: "#94a3b8", fontSize: 12 }}>Aucune notification à afficher.</div>}
      </div>
    </div>
  );
}
