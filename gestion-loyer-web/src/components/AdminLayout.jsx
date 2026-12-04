import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useEffect, useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import logo from "../assets/logo-akany-flm.png";
import ConfirmationDialog from "./ConfirmationDialog";
import { getNotifications } from "../services/notificationService";
import NotificationPopover from "./NotificationPopover";
import ChatbotWidget from "./ChatbotWidget";

function AdminLayout() {
  const { user, logoutUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logoutUser();
    navigate("/login");
  };

  const handleThemeToggle = () => {
    toggleTheme();
  };

  const isActive = (path) => location.pathname.startsWith(path);

  const breadcrumbMap = {
    "/admin": "Vue d'ensemble",
    "/admin/foyers": "Foyers",
    "/admin/contrats": "Contrats",
    "/admin/paiements": "Paiements",
    "/admin/impayes": "Impayés",
    "/admin/reclamations": "Réclamations",
    "/admin/parametres": "Inscription locataire",
    "/admin/rapports": "Rapports",
    "/admin/lots": "Lots",
    "/admin/notifications": "Notifications",
  };

  const currentBreadcrumb =
    Object.entries(breadcrumbMap).find(([path]) => location.pathname === path || location.pathname.startsWith(path))?.[1] ||
    "Vue d'ensemble";

  const navItems = [
    { to: "/admin", label: "Vue d'ensemble", exact: true },
    { to: "/admin/foyers", label: "Foyers & lots" },
    { to: "/admin/contrats", label: "Contrats" },
    { to: "/admin/paiements", label: "Paiements" },
    { to: "/admin/impayes", label: "Impayés" },
    { to: "/admin/reclamations", label: "Réclamations" },
    { to: "/admin/parametres", label: "Inscription locataire" },
    { to: "/admin/rapports", label: "Rapports" },
    { to: "/admin/lots", label: "Lots" },
  ];

  const userName = `${user?.prenom ?? "Marie"} ${user?.nom ?? "Kouamé"}`.trim();

  useEffect(() => {
    const id = user?.id || user?.idUtilisateur;
    if (!id) return;
    getNotifications(id).then((data) => setNotifications(Array.isArray(data) ? data : [])).catch(() => setNotifications([]));
  }, [user]);

  const unreadCount = notifications.filter((item) => item.lu !== "O").length;
  const recentNotifications = notifications.slice().sort((a, b) => new Date(b.dateEnvoi || 0) - new Date(a.dateEnvoi || 0)).slice(0, 3);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-brand-mark">
              <img src={logo} alt="Akany FLM" className="sidebar-brand-svg" />
            </div>
            <div className="sidebar-brand-text">Akany FLM</div>
          </div>
          <div className="sidebar-role">ESPACE ADMINISTRATEUR</div>
        </div>

        <nav className="sidebar-menu" aria-label="Navigation principale">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={
                item.exact
                  ? location.pathname === item.to
                    ? "sidebar-item active"
                    : "sidebar-item"
                  : isActive(item.to)
                    ? "sidebar-item active"
                    : "sidebar-item"
              }
            >
              <span className="sidebar-item-icon">
                {item.label === "Vue d'ensemble" && "▣"}
                {item.label === "Foyers & lots" && "▤"}
                {item.label === "Contrats" && "▣"}
                {item.label === "Paiements" && "◫"}
                {item.label === "Impayés" && "△"}
                {item.label === "Réclamations" && "◍"}
                {item.label === "Locataires" && "◌"}
                {item.label === "Rapports" && "▥"}
                {item.label === "Lots" && "▦"}
              </span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="sidebar-utility" onClick={toggleTheme} aria-label="Changer le thème">
            <span className="utility-icon">☼</span>
            {theme === "light" ? "Mode sombre" : "Mode clair"}
          </button>
          <button type="button" className="sidebar-utility logout" onClick={() => setDialogOpen(true)}>
            <span className="utility-icon">↪</span>
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <div className="topbar-breadcrumb">
            <span>Gestion locative</span>
            <span className="breadcrumb-separator">/</span>
            <strong>{currentBreadcrumb}</strong>
          </div>

          <div className="topbar-actions">
            <div className="topbar-popover-wrap">
              <button type="button" className="icon-button" aria-label="Recherche" aria-expanded={searchOpen} onClick={() => { setSearchOpen((value) => !value); setNotificationsOpen(false); }}>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="topbar-icon-svg"><circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M16 16L21 21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </button>
              {searchOpen && <div className="topbar-popover search-popover"><input autoFocus type="search" placeholder="Rechercher une page..." onChange={(event) => { const value = event.target.value.toLowerCase(); const match = navItems.find((item) => item.label.toLowerCase().includes(value)); if (match && value) window.requestAnimationFrame(() => {}); }} /><div className="popover-links">{navItems.map((item) => <Link key={item.to} to={item.to} onClick={() => setSearchOpen(false)}>{item.label}</Link>)}</div></div>}
            </div>
            <div className="topbar-popover-wrap">
              <button type="button" className="icon-button notification-button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen((value) => !value); setSearchOpen(false); }}>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="topbar-icon-svg"><path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" /><path d="M10 19a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                {unreadCount > 0 && <span className="notification-dot" aria-label={`${unreadCount} notification(s) non lue(s)`}>{unreadCount > 99 ? "99+" : unreadCount}</span>}
              </button>
              {notificationsOpen && (
                <NotificationPopover
                  idUtilisateur={user?.id || user?.idUtilisateur}
                  role="ADMIN"
                  onCloseSearch={() => setSearchOpen(false)}
                />
              )}
            </div>
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>
      </main>

      {dialogOpen && (
        <ConfirmationDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          onConfirm={handleLogout}
          title="Déconnexion"
          message="Êtes-vous sûr de vouloir vous déconnecter ?"
          confirmText="Oui, déconnecter"
          cancelText="Annuler"
        />
      )}

      <ChatbotWidget />
    </div>
  );
}

export default AdminLayout;