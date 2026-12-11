import { createContext, useContext, useState } from "react";

const normalizeUser = (user) => {
  if (!user) return null;
  const rawRole = String(user.role || user.roleUtilisateur || "").toUpperCase();
  return {
    ...user,
    id: user.id ?? user.idUtilisateur ?? null,
    role: rawRole.includes("LOC") ? "LOCATAIRE" : rawRole.includes("ADMIN") ? "ADMIN" : rawRole,
  };
};

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user");
    if (!saved) return null;
    try {
      return normalizeUser(JSON.parse(saved));
    } catch {
      localStorage.removeItem("user");
      return null;
    }
  });

  const loginUser = (userData) => {
    const token = userData?.token || localStorage.getItem("token");

    if (token) {
      localStorage.setItem("token", token);
    }

    const normalizedUser = normalizeUser(userData?.user || userData);
    setUser(normalizedUser);
    localStorage.setItem("user", JSON.stringify(normalizedUser));
  };

  const logoutUser = () => {
    setUser(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  };

  return (
    <AuthContext.Provider value={{ user, loginUser, logoutUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);