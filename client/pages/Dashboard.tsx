import { useState, useEffect } from "react";
import {
  AlertTriangle,
  Users,
  Clock,
  CheckCircle,
} from "lucide-react";
import KPICard from "../components/KPICard";
import CrimeAlertCard from "../components/CrimeAlertCard";
import "./Dashboard.css";

interface Crime {
  id: string;
  type: string;
  location: string;
  priority: "critical" | "high" | "medium" | "low";
  timestamp: string;
  description: string;
  status: "new" | "assigned" | "in_progress" | "resolved";
  assignedTo?: string;
}

const OFFICERS = [
  "SI Kavya Reddy",
  "Inspector Arun Sharma",
  "ASI Manikandan",
  "Inspector Sharmila Das",
  "SI Amanpreet Kaur",
  "ASI Srinivas Rao",
  "Inspector Chetan Patel",
  "Inspector Meera Shetty",
  "ASI Ankush Bansal",
  "ASI Prikshit Chaudhary"
];

export default function Dashboard() {
  const [crimes, setCrimes] = useState<Crime[]>([
    {
      id: "1",
      type: "Chain Snatching",
      location: "Lajpat Nagar, New Delhi",
      priority: "critical",
      timestamp: "2 minutes ago",
      description: "Multiple suspects on bike snatch gold chain",
      status: "in_progress",
    },
    {
      id: "2",
      type: "Hit and Run",
      location: "MG Road, Bengaluru",
      priority: "high",
      timestamp: "5 minutes ago",
      description: "Auto rickshaw collision, pedestrian injured",
      status: "assigned",
    },
    {
      id: "3",
      type: "Shop Theft",
      location: "Sarojini Market, Delhi",
      priority: "medium",
      timestamp: "15 minutes ago",
      description: "Mobile phone shop break-in, several devices missing",
      status: "assigned",
    },
    {
      id: "4",
      type: "Vandalism",
      location: "Marine Drive, Mumbai",
      priority: "low",
      timestamp: "1 hour ago",
      description: "Public property damaged along sea promenade",
      status: "assigned",
    },
    {
      id: "5",
      type: "Cyber Crime",
      location: "Hinjewadi IT Park, Pune",
      priority: "high",
      timestamp: "30 minutes ago",
      description: "Phishing attack emails reported to HR",
      status: "new",
    },
    {
      id: "6",
      type: "Kidnapping",
      location: "Salt Lake, Kolkata",
      priority: "critical",
      timestamp: "7 minutes ago",
      description: "Six-year-old missing from playground",
      status: "in_progress",
    },
    {
      id: "8",
      type: "Domestic Dispute",
      location: "Sector 22, Chandigarh",
      priority: "low",
      timestamp: "12 minutes ago",
      description: "Neighbors report loud argument, possible violence",
      status: "assigned",
    },
    {
      id: "9",
      type: "Murder Investigation",
      location: "Sector 21, Jaipur",
      priority: "critical",
      timestamp: "9 minutes ago",
      description: "Victim found with wounds; crime scene sealed for forensic analysis.",
      status: "in_progress",
    }
  ]);
  const [selectedCrime, setSelectedCrime] = useState<Crime | null>(null);
  const [assignModalCrime, setAssignModalCrime] = useState<Crime | null>(null);
  const [selectedOfficer, setSelectedOfficer] = useState(OFFICERS[0]);

  function handleStartAssign(id: string) {
    const found = crimes.find(c => c.id === id);
    if (found) {
      setAssignModalCrime(found);
      setSelectedOfficer(OFFICERS[0]);
    }
  }
  function handleAssignConfirm() {
    if (!assignModalCrime) return;
    setCrimes(crimes =>
      crimes.map(c =>
        c.id === assignModalCrime.id
          ? { ...c, assignedTo: selectedOfficer, status: "assigned" }
          : c
      )
    );
    setAssignModalCrime(null);
  }

  useEffect(() => {
    const interval = setInterval(() => {
      setCrimes(old => [
        ...old,
        {
          id: (old.length + 1).toString(),
          type: "Evidence Collection",
          location: "Green Fields, Lucknow",
          priority: "high",
          timestamp: "just now",
          description: "Forensic team dispatched for fingerprint and blood sample collection.",
          status: "assigned",
        },
      ]);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Command Center Dashboard</h1>
        <p className="dashboard-subtitle">
          Real-time monitoring and incident management
        </p>
      </div>
      <div className="kpi-grid">
        <KPICard
          title="Active Cases"
          value="24"
          icon={AlertTriangle}
          color="critical"
          change={3}
        />
        <KPICard
          title="Officers On Duty"
          value="156"
          icon={Users}
          color="accent"
          change={12}
        />
        <KPICard
          title="Response Time (Avg)"
          value="4.2 min"
          icon={Clock}
          color="success"
          change={-0.5}
        />
        <KPICard
          title="Cases Resolved"
          value="187"
          icon={CheckCircle}
          color="accent"
          change={8}
        />
      </div>
      <div className="dashboard-content">
        <div className="alerts-section">
          <div className="section-header">
            <h2>New Crime Alerts</h2>
            <div className="alert-filter-buttons">
              <button className="filter-btn active">All</button>
              <button className="filter-btn">Critical</button>
              <button className="filter-btn">High</button>
              <button className="filter-btn">Medium</button>
            </div>
          </div>
          <div className="crime-alerts-grid">
            {crimes.map((crime) => (
              <CrimeAlertCard
                key={crime.id}
                crime={crime}
                onAssignOfficer={() => handleStartAssign(crime.id)}
                onViewDetails={() => setSelectedCrime(crime)}
              />
            ))}
          </div>
        </div>
        {selectedCrime && (
          <DetailsModal crime={selectedCrime} onClose={() => setSelectedCrime(null)} />
        )}
        {assignModalCrime && (
          <AssignModal
            officers={OFFICERS}
            selectedOfficer={selectedOfficer}
            setSelectedOfficer={setSelectedOfficer}
            onClose={() => setAssignModalCrime(null)}
            onAssign={handleAssignConfirm}
          />
        )}
        {/* ...Stats section.... */}
      </div>
    </div>
  );
}

function AssignModal({ officers, selectedOfficer, setSelectedOfficer, onClose, onAssign }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ minWidth: 350, padding: 32 }}>
        <h3 style={{ marginBottom: 16 }}>Assign to Officer</h3>
        <select
          value={selectedOfficer}
          onChange={e => setSelectedOfficer(e.target.value)}
          style={{ fontSize: 16, width: "100%", padding: 10, borderRadius: 8, marginBottom: 20 }}
        >
          {officers.map(o => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ padding: "8px 18px", background: "#202438", border: "none", borderRadius: 8, color: "#fff" }}>Cancel</button>
          <button onClick={onAssign} style={{ padding: "8px 18px", background: "#17a2b8", border: "none", borderRadius: 8, color: "#fff" }}>Assign</button>
        </div>
      </div>
    </div>
  );
}

function DetailsModal({ crime, onClose }) {
  const priorityColors = {
    critical: "#f87171",
    high: "#fbbf24",
    medium: "#fde68a",
    low: "#34d399",
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{
        minWidth: 380,
        background: "#202438",
        borderRadius: 16,
        boxShadow: "0 2px 36px #0009",
        padding: "32px 28px"
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>{crime.type}</h2>
          <span style={{
            background: priorityColors[crime.priority],
            color: "#111",
            borderRadius: 20,
            padding: "3px 15px",
            fontWeight: 700
          }}>
            {crime.priority.toUpperCase()}
          </span>
        </div>
        <div style={{ color: "#e5e7ef", fontSize: 17, marginTop: 12, marginBottom: 10 }}>{crime.description}</div>
        <div style={{
          display: "grid",
          gridTemplateColumns: "max-content 1fr",
          rowGap: "8px", columnGap: "10px",
          fontSize: 15
        }}>
          <div style={{ fontWeight: 500 }}>Location:</div>
          <div>{crime.location}</div>
          <div style={{ fontWeight: 500 }}>Status:</div>
          <div>{crime.status.replace("_", " ")}</div>
          <div style={{ fontWeight: 500 }}>Time:</div>
          <div>{crime.timestamp}</div>
          <div style={{ fontWeight: 500 }}>Assigned Officer:</div>
          <div>{crime.assignedTo || <span style={{ color: "#f87171" }}>—</span>}</div>
        </div>
        <button onClick={onClose} style={{ marginTop: 18, background: "#353a50", color: "#fff", border: "none", borderRadius: 8, padding: "8px 24px", fontWeight: 600, float: "right" }}>Close</button>
      </div>
    </div>
  );
}
