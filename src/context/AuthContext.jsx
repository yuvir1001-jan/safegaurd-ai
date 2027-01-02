
import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem("cashguard_token")
  );

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("cashguard_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const login = (accessToken, userData) => {
    localStorage.setItem("cashguard_token", accessToken);
    localStorage.setItem("cashguard_user", JSON.stringify(userData));

    setToken(accessToken);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem("cashguard_token");
    localStorage.removeItem("cashguard_user");

    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
