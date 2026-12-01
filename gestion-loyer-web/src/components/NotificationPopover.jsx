import { useEffect, useMemo, useState } from "react";
import { getNotifications, markNotificationRead } from "../services/notificationService";

const dateLabel = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) + " • " + date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
};

export default function NotificationPopover({ idUtilisateur, role = "ADMIN", onCloseSearch }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("TOUTES");
  const [items, setItems] = useState([]);

  const load = async () => {
    if (!idUtilisateur) return;
    try {
      const data = await getNotifications(idUtilisateur);
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    }
  };

  useEffect(() => { load(); }, [idUtilisateur]);

  const sorted = useMemo(() => items.slice().sort((a, b) => new Date(b.dateEnvoi || 0) - new Date(a.dateEnvoi || 0)), [items]);
  const unreadCount = sorted.filter((item) => item.lu !== "O").length;
  const visible = sorted.filter((item) => filter === "NON_LUES" ? item.lu !== "O" : filter === "LUES" ? item.lu === "O" : true);
  const admin = role === "ADMIN";

  const markRead = async (item) => {
    if (item.lu === "O") return;
    await markNotificationRead(item.idNotification).catch(() => null);
    setItems((current) => current.map((notification) => notification.idNotification === item.idNotification ? { ...notification, lu: "O" } : notification));
  };

  const markAll = async () => {
    await Promise.all(sorted.filter((item) => item.lu !== "O").map((item) => markNotificationRead(item.idNotification).catch(() => null)));
    setItems((current) => current.map((item) => ({ ...item, lu: "O" })));
  };

  const headerTitle = admin ? "Notifications - Administrateur" : "Notifications - Locataire";

  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        className="icon-button notification-button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => { setOpen((value) => !value); onCloseSearch?.(); }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="topbar-icon-svg">
          <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M10 19a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
        {unreadCount > 0 && <span className="notification-dot" aria-label={`${unreadCount} notification(s) non lue(s)`}>{unreadCount > 99 ? "99+" : unreadCount}</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Centre des notifications"
          style={{ position: "absolute", right: 0, top: "calc(100% + 12px)", zIndex: 10030, width: admin ? 430 : 390, maxWidth: "calc(100vw - 32px)", maxHeight: 560, overflow: "hidden", background: "#ffffff", border: "1px solid #dfe7e5", borderRadius: 8, boxShadow: "0 18px 45px rgba(15, 23, 42, 0.16)" }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 16px", borderBottom: "1px solid #edf2f1" }}>
            <strong style={{ color: "#0f172a", fontSize: 13 }}>{headerTitle}</strong>
            <button type="button" onClick={markAll} disabled={!unreadCount} style={{ border: 0, background: unreadCount ? "#edfafa" : "#f1f5f4", color: unreadCount ? "#147d80" : "#94a3b8", borderRadius: 999, padding: "5px 9px", fontSize: 10, cursor: unreadCount ? "pointer" : "default" }}>{unreadCount} non lue{unreadCount > 1 ? "s" : ""}</button>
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
                  onClick={() => markRead(item)}
                  style={{ position: "relative", width: "100%", textAlign: "left", border: "1px solid #edf2f1", borderLeft: `3px solid ${unread ? "#147d80" : "#dbe4e3"}`, borderRadius: 7, background: unread ? "#ffffff" : "#f8fafc", padding: admin ? "11px 30px 10px 12px" : "12px 32px 11px 14px", cursor: "pointer" }}
                >
                  {unread && <span style={{ position: "absolute", right: 10, top: 13, width: 7, height: 7, borderRadius: "50%", background: "#147d80" }} />}
                  <strong style={{ display: "block", color: "#1e293b", fontSize: 12, marginBottom: 4 }}>{item.titre || "Notification"}</strong>
                  <span style={{ display: "block", color: "#64748b", fontSize: 11, lineHeight: 1.45 }}>{item.message || "Aucun détail disponible."}</span>
                  <span style={{ display: "block", color: "#94a3b8", fontSize: 9, marginTop: 7 }}>{dateLabel(item.dateEnvoi)}</span>
                </button>
              );
            }) : <div style={{ padding: 24, textAlign: "center", color: "#94a3b8", fontSize: 12 }}>Aucune notification à afficher.</div>}
          </div>
        </div>
      )}
    </div>
  );
}
