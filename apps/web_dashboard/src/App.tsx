import type { ReactNode } from "react";
import type { ReactNode } from "react";
import { Navigate, Route, Routes, Link, useNavigate } from "react-router-dom";
import { getToken, setToken } from "./api";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Leads from "./pages/Leads";
import AttendanceReport from "./pages/AttendanceReport";
import Campaigns from "./pages/Campaigns";
import Projects from "./pages/Projects";
import Performance from "./pages/Performance";

function Shell({ children }: { children: ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="layout">
      <aside className="sidebar">
        <strong>Southside CRM</strong>
        <nav>
          <Link to="/">Dashboard</Link>
          <Link to="/leads">Leads</Link>
          <Link to="/attendance">Attendance</Link>
          <Link to="/performance">Performance</Link>
          <Link to="/campaigns">Campaigns</Link>
          <Link to="/projects">Projects</Link>
        </nav>
        <button
          className="secondary"
          style={{ marginTop: "2rem" }}
          type="button"
          onClick={() => {
            setToken(null);
            nav("/login");
          }}
        >
          Log out
        </button>
      </aside>
      <main>{children}</main>
    </div>
  );
}

function Private({ children }: { children: ReactNode }) {
  if (!getToken()) return <Navigate to="/login" replace />;
  return <Shell>{children}</Shell>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <Private>
            <Dashboard />
          </Private>
        }
      />
      <Route
        path="/leads"
        element={
          <Private>
            <Leads />
          </Private>
        }
      />
      <Route
        path="/attendance"
        element={
          <Private>
            <AttendanceReport />
          </Private>
        }
      />
      <Route
        path="/performance"
        element={
          <Private>
            <Performance />
          </Private>
        }
      />
      <Route
        path="/campaigns"
        element={
          <Private>
            <Campaigns />
          </Private>
        }
      />
      <Route
        path="/projects"
        element={
          <Private>
            <Projects />
          </Private>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
