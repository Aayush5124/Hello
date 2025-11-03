import { useState, useEffect } from "react";
import { Bell, Settings, User } from "lucide-react";
import "./Navbar.css";

const FORENSIC_UPDATES = [
  "DNA match found in murder investigation (Jaipur)",
  "Forensic report submitted for chain snatching case",
  "Evidence collected: blood sample from Salt Lake crime scene",
  "Footprint analysis complete – suspect identified",
  "Latent fingerprints isolated in vandalism case",
  "Toxicology report flagged suspicious substances",
  "Fiber evidence analyzed for kidnapping investigation",
  "Time-of-death estimation updated by pathology team",
  "Autopsy results delivered for unidentified body",
  "Crime scene photos uploaded for expert review",
  "Forensic team dispatched to MG Road, Bengaluru",
  "Trace chemicals detected on tool from shop theft",
  "Micro trace analysis reveals unique soil sample"
];

export default function Navbar() {
  const [notifications, setNotifications] = useState([
    { id: 1, text: "Evidence collected: witness statement in chain snatching", time: "1 min ago" },
    { id: 2, text: "DNA profile uploaded to national database", time: "3 min ago" },
    { id: 3, text: "Forensic team dispatched to Salt Lake crime scene", time: "7 min ago" }
  ]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      // Add a new random forensic update every 35 seconds
      setNotifications(old => [
        {
          id: old.length + 1,
          text: FORENSIC_UPDATES[Math.floor(Math.random() * FORENSIC_UPDATES.length)],
          time: "just now"
        },
        ...old
      ]);
    }, 35000);
    return () => clearInterval(interval);
  }, []);

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <h1 className="navbar-title">Police Department Command Center</h1>
      </div>
      <div className="navbar-right" style={{position: 'relative'}}>
        <button className="navbar-icon-btn" title="Notifications" onClick={toggleNotifications}>
          <Bell size={20} />
          {notifications.length > 0 && (
            <span className="notification-badge">{notifications.length}</span>
          )}
        </button>
        {showNotifications && (
          <div style={{
            position: "absolute",
            top: "40px",
            right: "0",
            width: "330px",
            background: "#192136",
            color: "#e5e7ef",
            boxShadow: "0 6px 32px #0009",
            borderRadius: "12px",
            zIndex: 1000,
            padding: "13px",
            maxHeight: "340px",
            overflowY: "auto",
          }}>
            <h4 style={{ margin: "0 0 10px 0", fontWeight: 700, fontSize: 20 }}>Notifications</h4>
            {notifications.length === 0 ? (
              <div style={{
                color: "#9ca3af", fontStyle: "italic", padding: 10, textAlign: "center"
              }}>No notifications</div>
            ) : (
              notifications.slice(0, 12).map((n) => (
                <div key={n.id} style={{
                  padding: "12px 6px",
                  borderBottom: "1px solid #232a42",
                  marginBottom: 2,
                  background: "#232847",
                  borderRadius: 7,
                  marginTop: 6,
                  fontSize: 15,
                  fontWeight: 600,
                  letterSpacing: "0.03em"
                }}>
                  <span style={{
                    display: "inline-block",
                    color: "#38bdf8",
                    marginRight: 8,
                    fontWeight: 700,
                    letterSpacing: 0.01
                  }}>
                    &#9679;
                  </span>
                  {n.text}
                  <div style={{ color: "#8b95ad", fontSize: 12, marginTop: 2, fontWeight: 400 }}>{n.time}</div>
                </div>
              ))
            )}
            <button
              onClick={() => setNotifications([])}
              style={{
                marginTop: 16,
                width: "100%",
                padding: "10px",
                backgroundColor: "#293146",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: 600
              }}
            >
              Clear All
            </button>
          </div>
        )}

        <button className="navbar-icon-btn" title="Settings">
          <Settings size={20} />
        </button>
        <div className="navbar-user">
          <div className="navbar-user-avatar">
            <User size={18} />
          </div>
          <div className="navbar-user-info">
            <p className="navbar-user-name">Inspector Admin</p>
            <p className="navbar-user-role">Admin</p>
          </div>
        </div>
      </div>
    </nav>
  );
}
