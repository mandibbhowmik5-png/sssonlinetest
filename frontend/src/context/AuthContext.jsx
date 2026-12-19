import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("ctet_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("ctet_token");
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get("/auth/me")
      .then((res) => {
        if (res.data?.user) {
          setUser(res.data.user);
          localStorage.setItem("ctet_user", JSON.stringify(res.data.user));
        }
      })
      .catch(() => {
        localStorage.removeItem("ctet_token");
        localStorage.removeItem("ctet_user");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const saveSession = (token, userData) => {
    localStorage.setItem("ctet_token", token);
    localStorage.setItem("ctet_user", JSON.stringify(userData));
    setUser(userData);
  };

  const login = async (credentials) => {
    const res = await api.post("/auth/login", credentials);
    saveSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await api.post("/auth/register", payload);
    if (res.data.token && res.data.user) {
      saveSession(res.data.token, res.data.user);
    }
    return res.data;
  };

  const verifyRegisterOtp = async (payload) => {
    const res = await api.post("/auth/verify-register-otp", payload);
    saveSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const registerAdmin = async (payload) => {
    const res = await api.post("/auth/admin-register", payload);
    saveSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const updateUserLocal = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem("ctet_user", JSON.stringify(updatedUser));
  };

  const selectStudentClass = async (studentClass) => {
    const res = await api.put("/auth/select-class", { studentClass });
    if (res.data?.user) {
      updateUserLocal(res.data.user);
    }
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem("ctet_token");
    localStorage.removeItem("ctet_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "admin",
        login,
        register,
        verifyRegisterOtp,
        registerAdmin,
        selectStudentClass,
        logout,
        updateUserLocal
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
