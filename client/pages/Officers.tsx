import React, { useRef, useState } from "react";
import "./Officers.css";

type Officer = {
  id: string;
  name: string;
  badge: string;
  status: "on_duty" | "on_assignment" | "off_duty";
  currentCase: string;
  location: { lat: number; lng: number };
};

const DEFAULT_OFFICERS: Officer[] = [
  { id: "B2401", name: "Inspector Kavya Reddy", badge: "B2401", status: "on_duty", currentCase: "", location: { lat: 28.6139, lng: 77.2090 } },
  { id: "B2402", name: "SI Arvind Patel", badge: "B2402", status: "on_assignment", currentCase: "CASE-982", location: { lat: 22.7196, lng: 75.8577 } },
  { id: "B2403", name: "ASI Priya Sharma", badge: "B2403", status: "off_duty", currentCase: "", location: { lat: 19.076, lng: 72.8777 } },
  { id: "B2404", name: "Inspector Ramesh Kumar", badge: "B2404", status: "on_duty", currentCase: "", location: { lat: 13.0827, lng: 80.2707 } }
];

export default function OfficersPage() {
  const [officers, setOfficers] = useState<Officer[]>(DEFAULT_OFFICERS);
  const [loading, setLoading] = useState(false);
  const [simulate, setSimulate] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const mapRef = useRef<HTMLDivElement>(null);

  function focusOfficer(o: Officer) {}

  async function allocate(officerId: string) {
    const caseId = prompt("Assign officer to case id:");
    if (!caseId) return;
    setOfficers((list) =>
      list.map((o) =>
        o.id === officerId ? { ...o, currentCase: caseId, status: "on_assignment" } : o
      )
    );
    alert("Officer assigned");
  }

  function toggleSelect(id: string, checked: boolean) {
    setSelectedIds((s) => ({ ...s, [id]: checked }));
  }

  function selectAll(checked: boolean) {
    const map: Record<string, boolean> = {};
    filtered.forEach((o) => (map[o.id] = checked));
    setSelectedIds(map);
  }

  function exportCSV() {
    if (!officers.length) return alert('No officers to export');
    const rows = [
      "id,name,badge,status,lat,lng,currentCase",
      ...officers.map(
        o =>
          `${o.id},${o.name},${o.badge},${o.status},${o.location.lat},${o.location.lng},${o.currentCase || ""}`
      )
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `officers_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filtered = officers.filter(
    (o) =>
      o.name.toLowerCase().includes(query.toLowerCase()) ||
      o.badge.toLowerCase().includes(query.toLowerCase()) ||
      o.id.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="officers-page">
      <div className="page-heading">
        <div className="heading-inner">
          <div className="heading-icon">👮</div>
          <div>
            <h1>Officer Management</h1>
            <p className="heading-sub">
              Track officer locations, assignments, and schedules in real-time with smart allocation
            </p>
          </div>
        </div>
      </div>

      <div className="officers-header" style={{ marginTop: 0 }}>
        <div className="actions">
          <button className="btn" onClick={() => setOfficers(DEFAULT_OFFICERS)}>
            {loading ? "Loading..." : "Refresh"}
          </button>
          <label className="toggle">
            <input type="checkbox" checked={simulate} onChange={(e) => setSimulate(e.target.checked)} />
            Simulate movement
          </label>
          <button className="btn" onClick={exportCSV}>Export CSV</button>
          <input
            placeholder="Search name, badge or id"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ marginLeft: 12, padding: 6, borderRadius: 6, border: '1px solid var(--border-color)' }}
          />
        </div>
      </div>

      <div className="officers-body">
        {/* DEMO: Render either real map or fallback placeholder */}
        <div
          ref={mapRef}
          className="officers-map"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "radial-gradient(ellipse 70% 60% at 60% 30%, #25293e 0%, #141827 100%)",
            minHeight: 560
          }}>
          <span style={{ color: "#7287c9", fontWeight: 600, fontSize: 24, letterSpacing: "0.01em" }}>
            {/** To integrate a real map, render your map here **/}
            Officer Map goes here
          </span>
        </div>
        <div className="officers-side">
          <div className="section">
            <h3>Roster</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div className="text-secondary">Showing {filtered.length} of {officers.length}</div>
              <div>
                <label style={{ marginRight: 8 }}>
                  <input type="checkbox" onChange={(e) => selectAll(e.target.checked)} /> Select all
                </label>
              </div>
            </div>
            <table className="roster">
              <thead>
                <tr>
                  <th></th>
                  <th>Name</th>
                  <th>Badge</th>
                  <th>Status</th>
                  <th>Case</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={!!selectedIds[o.id]}
                        onChange={(e) => toggleSelect(o.id, e.target.checked)}
                      />
                    </td>
                    <td>{o.name}</td>
                    <td>{o.badge}</td>
                    <td>
                      <span className={`status-badge ${o.status}`}>
                        {o.status.replace("_", " ").replace(/\b\w/g, ch => ch.toUpperCase())}
                      </span>
                    </td>
                    <td>{o.currentCase || '—'}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button className="btn" onClick={() => focusOfficer(o)}>Locate</button>
                        <button className="btn secondary" onClick={() => allocate(o.id)}>Assign</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="section" style={{ marginTop: 12 }}>
            <h3>Stats</h3>
            <div className="stats-grid">
              <div className="stat">Total<br /><strong>{officers.length}</strong></div>
              <div className="stat">On Duty<br /><strong>{officers.filter(o => o.status === 'on_duty').length}</strong></div>
              <div className="stat">On Assignment<br /><strong>{officers.filter(o => o.status === 'on_assignment').length}</strong></div>
              <div className="stat">Off Duty<br /><strong>{officers.filter(o => o.status === 'off_duty').length}</strong></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
