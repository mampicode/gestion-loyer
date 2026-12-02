import { useEffect, useMemo, useState } from "react";
import { registerLocataire } from "../../services/authService";
import { getLocataires, getUtilisateurs } from "../../services/locataireService";
import { useToast } from "../../context/ToastContext";

const initialForm = {
  prenom: "",
  nom: "",
  email: "",
  telephone: "",
  adresse: "",
  pieceIdentite: "",
};

function LocatairesPage() {
  const [locataires, setLocataires] = useState([]);
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("Tous les rôles");
  const [statusFilter, setStatusFilter] = useState("Tous les statuts");
  const [page, setPage] = useState(1);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(initialForm);
  const pageSize = 6;
  const { addToast } = useToast();

  const load = async () => {
    const [locataireData, utilisateurData] = await Promise.all([
      getLocataires().catch(() => []),
      getUtilisateurs().catch(() => []),
    ]);
    setLocataires(Array.isArray(locataireData) ? locataireData : []);
    setUtilisateurs(Array.isArray(utilisateurData) ? utilisateurData : []);
  };

  useEffect(() => {
    load();
  }, []);

  const rows = useMemo(
    () => {
      const source = utilisateurs.length ? utilisateurs : locataires;
      return source.map((item) => {
        const locataire = item.utilisateur ? item : { utilisateur: item };
        const user = locataire.utilisateur || item;
        const roleName =
          user.role?.nom ||
          user.role?.name ||
          (locataire.idUtilisateur ? "Locataire" : "Utilisateur");
        return {
          id: user.idUtilisateur || item.idUtilisateur || item.id,
          prenom: user.prenom || "",
          nom: user.nom || "",
          email: user.email || "",
          role:
            String(roleName).toUpperCase().includes("LOC")
              ? "Locataire"
              : String(roleName).toUpperCase().includes("ADMIN")
              ? "Administrateur"
              : roleName,
          statut: String(user.statut || "ACTIF").toUpperCase(),
          derniereConnexion: user.derniereConnexion || user.dateCreation,
        };
      });
    },
    [locataires, utilisateurs]
  );

  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        const matchesSearch = `${row.prenom} ${row.nom} ${row.email}`
          .toLowerCase()
          .includes(search.trim().toLowerCase());
        const matchesRole =
          roleFilter === "Tous les rôles" || row.role === roleFilter;
        const matchesStatus =
          statusFilter === "Tous les statuts" ||
          (statusFilter === "Actif" ? row.statut === "ACTIF" : row.statut !== "ACTIF");
        return matchesSearch && matchesRole && matchesStatus;
      }),
    [rows, search, roleFilter, statusFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const formatConnection = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return `${date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
    })} - ${date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  };

  const handleInvite = async (event) => {
    event.preventDefault();
    if (!form.prenom || !form.nom || !form.email) {
      setMessage("Veuillez renseigner le prénom, le nom et l’adresse e-mail.");
      addToast("Veuillez renseigner les champs obligatoires.", { appearance: "warning" });
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setMessage("Veuillez saisir une adresse e-mail valide.");
      addToast("Adresse e-mail invalide.", { appearance: "error" });
      return;
    }
    setSubmitting(true);
    setMessage("");
    try {
      const response = await registerLocataire(form);
      const responseMessage = response?.message || "Compte locataire créé avec succès.";
      setMessage(responseMessage);
      if (/existe déjà|introuvable|impossible/i.test(responseMessage)) {
        addToast(responseMessage, { appearance: "error" });
        return;
      }
      addToast(responseMessage, { appearance: "success" });
      setForm(initialForm);
      setInviteOpen(false);
      await load();
    } catch (error) {
      const message = error?.response?.data?.message || "Impossible d’inscrire ce locataire.";
      setMessage(message);
      addToast(message, { appearance: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const activeCount = rows.filter((row) => row.statut === "ACTIF").length;
  const pendingCount = rows.filter((row) =>
    ["INACTIF", "INVITE", "EN_ATTENTE", "PENDING"].includes(row.statut)
  ).length;

  if (inviteOpen) {
    const inputStyle = { width: "100%", boxSizing: "border-box", height: 44, border: "1px solid #dfe6e9", borderRadius: 7, background: "#fff", padding: "0 12px", color: "#334155", outline: "none" };

    return (
      <div className="tenant-registration-page" style={{ width: "100%", maxWidth: 1180 }}>
        <div className="tenant-registration-header-row">
          <div className="tenant-registration-breadcrumb">
            <span>Gestion locative</span>
            <span className="tenant-registration-separator">/</span>
            <span className="tenant-registration-current">
              Inscription locataire
            </span>
          </div>
        </div>
        <div className="tenant-registration-title-block" style={{ margin: "18px 0 22px" }}>
          <h1 style={{ margin: 0, color: "#25374a", fontSize: 28 }}>Inscrire un locataire</h1>
          <p>Créez son dossier et envoyez-lui un accès temporaire par e-mail.</p>
        </div>
        <div className="tenant-registration-layout" style={{ display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(260px, 0.75fr)", gap: 28, alignItems: "start" }}>
          <div className="tenant-registration-form-card" style={{ background: "#fff", border: "1px solid #dfe7ea", borderRadius: 10, padding: 22 }}>
            <div className="tenant-registration-card-title">
              01 Informations du locataire
            </div>
            <form
              onSubmit={handleInvite}
              className="tenant-registration-form"
            >
              <div className="tenant-registration-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                <div className="tenant-form-field">
                  <label htmlFor="prenom">
                    Prénom <span>*</span>
                  </label>
                  <input
                    id="prenom"
                    name="prenom"
                    value={form.prenom}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        prenom: event.target.value,
                      }))
                    }
                    placeholder="Nadia"
                    required
                    style={inputStyle}
                  />
                </div>
                <div className="tenant-form-field">
                  <label htmlFor="nom">
                    Nom <span>*</span>
                  </label>
                  <input
                    id="nom"
                    name="nom"
                    value={form.nom}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        nom: event.target.value,
                      }))
                    }
                    placeholder="Coulibaly"
                    required
                    style={inputStyle}
                  />
                </div>
                <div className="tenant-form-field tenant-form-field-full">
                  <label htmlFor="email">
                    Adresse e-mail <span>*</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        email: event.target.value,
                      }))
                    }
                    placeholder="nadia.coulibaly@email.com"
                    required
                    style={inputStyle}
                  />
                </div>
                <div className="tenant-form-field tenant-form-field-full">
                  <label htmlFor="telephone">Téléphone</label>
                  <input
                    id="telephone"
                    name="telephone"
                    value={form.telephone}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        telephone: event.target.value,
                      }))
                    }
                    placeholder="+261 34 00 000 00"
                    style={inputStyle}
                  />
                </div>
                <div className="tenant-form-field tenant-form-field-full">
                  <label htmlFor="adresse">Adresse</label>
                  <input
                    id="adresse"
                    name="adresse"
                    value={form.adresse}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        adresse: event.target.value,
                      }))
                    }
                    placeholder="Rue du Lac, Antananarivo"
                    style={inputStyle}
                  />
                </div>
                <div className="tenant-form-field tenant-form-field-full">
                  <label htmlFor="pieceIdentite">Pièce d’identité</label>
                  <input
                    id="pieceIdentite"
                    name="pieceIdentite"
                    value={form.pieceIdentite}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        pieceIdentite: event.target.value,
                      }))
                    }
                    placeholder="CNI 12345678"
                    style={inputStyle}
                  />
                </div>
              </div>
              {message && <div className="tenant-registration-alert">{message}</div>}
              <div className="tenant-registration-actionrow">
                <div className="tenant-registration-required-note">
                  <span>*</span> Champs obligatoires
                </div>
                <div className="tenant-registration-actions">
                  <button
                    type="button"
                    className="tenant-btn-secondary"
                    onClick={() => setInviteOpen(false)}
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="tenant-btn-primary"
                    disabled={submitting}
                  >
                    {submitting
                      ? "Envoi..."
                      : "Inscrire et envoyer l’accès"}{" "}
                    <span>→</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
          <aside className="tenant-registration-side-card">
            <div className="tenant-registration-card-title">
              Un accès, en trois étapes
            </div>
            <ol className="tenant-registration-steps">
              <li>
                <span>1</span>
                <div>
                  <strong>Inscrire le locataire</strong>
                  <p>Enregistrez son nom et son adresse e-mail.</p>
                </div>
              </li>
              <li>
                <span>2</span>
                <div>
                  <strong>Envoyer les identifiants</strong>
                  <p>Il reçoit un accès temporaire personnel.</p>
                </div>
              </li>
              <li>
                <span>3</span>
                <div>
                  <strong>Activer son espace</strong>
                  <p>Il choisit son mot de passe définitif.</p>
                </div>
              </li>
            </ol>
          </aside>
        </div>
        <button
          type="button"
          onClick={() => setInviteOpen(false)}
          style={{ border: 0, background: "transparent", color: "#64748b", cursor: "pointer", padding: "8px 0", marginBottom: 4 }}
        >
          ← Retour aux utilisateurs
        </button>
      </div>
    );
  }

  return (
    <div className="users-page">
      {message && (
        <div className="tenant-registration-alert success">{message}</div>
      )}
      <div className="users-header-row">
        <div>
          <h1>Utilisateurs & accès</h1>
          <p>Des comptes sécurisés, des rôles clairement définis.</p>
        </div>
        <button
          type="button"
          className="invite-btn"
          onClick={() => {
            setForm(initialForm);
            setMessage("");
            setInviteOpen(true);
          }}
        >
          + Inviter un locataire
        </button>
      </div>
      <div className="users-summary-grid">
        <div className="user-summary-card">
          <span>Utilisateurs</span>
          <strong>{rows.length}</strong>
          <small>
            {activeCount} administrateurs • {rows.length - activeCount} locataires
          </small>
        </div>
        <div className="user-summary-card">
          <span>Invitations en attente</span>
          <strong>{pendingCount}</strong>
          <small>Mails de passe temporaire transmis</small>
        </div>
        <div className="user-summary-card">
          <span>Comptes actifs</span>
          <strong>{activeCount}</strong>
          <small>Accès à l’espace personnel</small>
        </div>
      </div>
      <div className="users-toolbar">
        <label className="users-search-wrap">
          <span className="search-icon">⌕</span>
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Rechercher un nom, un e-mail..."
          />
        </label>
        <div className="users-select-wrap">
          <select
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value);
              setPage(1);
            }}
          >
            <option>Tous les rôles</option>
            <option>Administrateur</option>
            <option>Locataire</option>
          </select>
        </div>
        <div className="users-select-wrap">
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
          >
            <option>Tous les statuts</option>
            <option>Actif</option>
            <option>En attente</option>
          </select>
        </div>
      </div>
      <div className="users-table-panel">
        <table className="users-table">
          <thead>
            <tr>
              <th>Utilisateur</th>
              <th>Adresse e-mail</th>
              <th>Rôle</th>
              <th>Statut</th>
              <th>Dernière connexion</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {visible.length ? (
              visible.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>
                      {row.prenom} {row.nom}
                    </strong>
                  </td>
                  <td>{row.email}</td>
                  <td>
                    <span
                      className={`role-badge ${
                        row.role === "Administrateur" ? "admin" : "tenant"
                      }`}
                    >
                      {row.role}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`status-badge ${
                        row.statut === "ACTIF" ? "active" : "pending"
                      }`}
                    >
                      {row.statut === "ACTIF" ? "Actif" : "En attente"}
                    </span>
                  </td>
                  <td>{formatConnection(row.derniereConnexion)}</td>
                  <td className="users-actions-col">
                    <button
                      type="button"
                      className="more-btn"
                      aria-label="Actions"
                    >
                      •••
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan="6"
                  style={{ textAlign: "center", height: "220px" }}
                >
                  Aucun utilisateur trouvé.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="users-footer">
        <span>
          {filtered.length} utilisateurs affichés - {rows.length} au total
        </span>
        <div className="users-pagination">
          <button
            type="button"
            className="pagination-arrow"
            disabled={page === 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            ‹
          </button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map(
            (number) => (
              <button
                type="button"
                key={number}
                className={`page-number ${
                  number === page ? "active" : ""
                }`}
                onClick={() => setPage(number)}
              >
                {number}
              </button>
            )
          )}
          <button
            type="button"
            className="pagination-arrow"
            disabled={page === totalPages}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}

export default LocatairesPage;