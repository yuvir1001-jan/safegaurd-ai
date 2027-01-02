
import { useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";

import Dashboard from "./pages/Dashboard";
import BusinessProfile from "./pages/BusinessProfile";
import Transactions from "./pages/Transactions";
import Payments from "./pages/Payments";
import Forecast from "./pages/Forecast";
import Simulator from "./pages/Simulator";
import CreditAssessment from "./pages/CreditAssessment";
import Settings from "./pages/Settings";
import Insights from "./pages/Insights";

import Login from "./pages/Login";
import Register from "./pages/Register";

function ProtectedLayout() {
  const { token } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="app-shell min-h-screen text-ink">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main-panel min-h-screen lg:ml-[264px]">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        <main className="mx-auto w-full max-w-[1600px] px-4 pb-10 pt-5 sm:px-6 lg:px-9 lg:pt-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/business-profile" element={<BusinessProfile />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/cash-flow-forecast" element={<Forecast />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/scenario-simulator" element={<Simulator />} />
            <Route path="/credit-assessment" element={<CreditAssessment />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const { token } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={token ? <Navigate to="/" replace /> : <Login />}
      />

      <Route
        path="/register"
        element={token ? <Navigate to="/" replace /> : <Register />}
      />

      <Route
        path="/*"
        element={<ProtectedLayout />}
      />
    </Routes>
  );
}
