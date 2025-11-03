import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  MapPin,
  Users,
  AlertCircle,
  Heart,
} from "lucide-react";
import "./Sidebar.css";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/" },
  { icon: FileText, label: "Cases", path: "/cases" },
  { icon: MapPin, label: "Hotspots", path: "/hotspots" },
  { icon: Users, label: "Officers", path: "/officers" },
  { icon: AlertCircle, label: "Alerts", path: "/alerts" },
  { icon: Heart, label: "Referrals", path: "/referrals" },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">🚔</div>
        <div>
          <h2 className="sidebar-brand-text">PD CMS</h2>
          <p className="sidebar-brand-sub">Command System</p>
        </div>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map(({ icon: Icon, label, path }) => (
          <Link
            key={path}
            to={path}
            className={`sidebar-nav-item ${
              location.pathname === path ? "active" : ""
            }`}
          >
            <Icon size={20} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-stats">
          <div className="stat-item">
            <div className="stat-value">24</div>
            <div className="stat-label">Active Cases</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">8</div>
            <div className="stat-label">On Duty</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
