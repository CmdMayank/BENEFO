import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Default to logged-in demo state for seamless hackathon demonstration
  const [user, setUser] = useState({
    id: "usr-ramesh-patel",
    fullName: "Ramesh Chandra Patel",
    email: "ramesh.patel.farmer@gmail.com",
    phone: "+91 98765 43210",
    state: "Uttar Pradesh",
    district: "Gorakhpur",
    role: "citizen",
    avatar: "RP",
    isAuthenticated: true
  });

  const [loading, setLoading] = useState(false);

  const login = (emailOrPhone, password) => {
    setLoading(true);
    setTimeout(() => {
      setUser({
        id: "usr-ramesh-patel",
        fullName: "Ramesh Chandra Patel",
        email: emailOrPhone.includes("@") ? emailOrPhone : "ramesh.patel.farmer@gmail.com",
        phone: !emailOrPhone.includes("@") ? emailOrPhone : "+91 98765 43210",
        state: "Uttar Pradesh",
        district: "Gorakhpur",
        role: "citizen",
        avatar: "RP",
        isAuthenticated: true
      });
      setLoading(false);
    }, 400);
  };

  const register = (data) => {
    setLoading(true);
    setTimeout(() => {
      setUser({
        id: "usr-" + Date.now(),
        fullName: data.fullName,
        email: data.email || "citizen@benefo.in",
        phone: data.mobileNumber || "+91 98765 11111",
        state: data.state || "All India",
        district: data.district || "Default",
        role: "citizen",
        avatar: data.fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2),
        isAuthenticated: true
      });
      setLoading(false);
    }, 500);
  };

  const logout = () => {
    setUser(null);
  };

  const loginAsDemo = () => {
    setUser({
      id: "usr-ramesh-patel",
      fullName: "Ramesh Chandra Patel",
      email: "ramesh.patel.farmer@gmail.com",
      phone: "+91 98765 43210",
      state: "Uttar Pradesh",
      district: "Gorakhpur",
      role: "citizen",
      avatar: "RP",
      isAuthenticated: true
    });
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user?.isAuthenticated, login, register, logout, loginAsDemo, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
