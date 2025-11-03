import { useState } from "react";
import "./Cases.css";

type Case = {
  id: string;
  type: string;
  location: string;
  region: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "new" | "assigned" | "in_progress" | "resolved";
  assignedTo?: string;
  timestamp: number;
};

type CaseDetail = Case & {
  timeline: { id: string; title: string; description?: string; timestamp: number }[];
  notes: { id: string; kind: string; author: string; text: string; createdAt: number }[];
  evidence: { id: string; kind: string; name: string; uploadedAt: number; authenticityScore: number; authenticityFlags: string[]; dataUrl?: string; url?: string }[];
  audit: { id: string; title: string; timestamp: number }[];
};

const sampleCases: Case[] = [
  { id: "DL-1001", type: "Chain Snatching", location: "Lajpat Nagar", region: "Delhi", priority: "critical", status: "in_progress", assignedTo: "Inspector Arun Sharma", timestamp: Date.now() },
  { id: "KA-2002", type: "Hit and Run", location: "MG Road", region: "Bengaluru", priority: "high", status: "assigned", assignedTo: "SI Kavya Reddy", timestamp: Date.now() - 100000 },
  { id: "TN-3003", type: "Shop Theft", location: "T Nagar", region: "Chennai", priority: "medium", status: "assigned", assignedTo: "ASI Manikandan", timestamp: Date.now() - 900000 },
  { id: "MH-4004", type: "Cyber Crime", location: "Hinjewadi IT Park", region: "Pune", priority: "high", status: "new", assignedTo: "", timestamp: Date.now() - 740000 },
  { id: "WB-5005", type: "Kidnapping", location: "Salt Lake", region: "Kolkata", priority: "critical", status: "in_progress", assignedTo: "Inspector Sharmila Das", timestamp: Date.now() - 1240000 },
  { id: "CH-6006", type: "Domestic Dispute", location: "Sector 22", region: "Chandigarh", priority: "low", status: "assigned", assignedTo: "SI Amanpreet Kaur", timestamp: Date.now() - 5940000 },
  { id: "AP-7007", type: "Vandalism", location: "RK Beach", region: "Visakhapatnam", priority: "low", status: "assigned", assignedTo: "ASI Srinivas Rao", timestamp: Date.now() - 22940000 },
  { id: "GJ-8008", type: "Jewelry Heist", location: "Manek Chowk", region: "Ahmedabad", priority: "medium", status: "assigned", assignedTo: "Inspector Chetan Patel", timestamp: Date.now() - 123940000 },
];

const sampleDetails: Record<string, CaseDetail> = {
  "DL-1001": {
    ...sampleCases[0],
    timeline: [
      { id: "t1", title: "Reported", description: "Gold chain snatched by bikers", timestamp: Date.now() - 420000 },
      { id: "t2", title: "CCTV footage collected", description: "Camera near juice corner captured incident", timestamp: Date.now() - 390000 }
    ],
    notes: [
      { id: "n1", kind: "officer_note", author: "Inspector Arun Sharma", text: "Bike number partially visible, checking database", createdAt: Date.now() - 360000 }
    ],
    evidence: [],
    audit: [
      { id: "a1", title: "FIR registered", timestamp: Date.now() - 420000 }
    ]
  },
  "KA-2002": {
    ...sampleCases[1],
    timeline: [
      { id: "t1", title: "Victim hospitalized", description: "Pedestrian out of danger", timestamp: Date.now() - 990000 },
      { id: "t2", title: "Eyewitness located", description: "Auto driver statement recorded", timestamp: Date.now() - 400000 }
    ],
    notes: [
      { id: "n1", kind: "officer_note", author: "SI Kavya Reddy", text: "Tracking CCTV to find the car", createdAt: Date.now() - 300000 }
    ],
    evidence: [],
    audit: [
      { id: "a1", title: "Initial report filed", timestamp: Date.now() - 800000 }
    ]
  },
  // ...add more sample details for the other cases using Indian names.
};

export default function CasesPage() {
  const [cases] = useState<Case[]>(sampleCases);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [detail, setDetail] = useState<CaseDetail | null>(null);

  function openCase(id: string) {
    setDetail(sampleDetails[id] || null);
  }

  function toggleAll(v: boolean) {
    const out: Record<string, boolean> = {};
    for (const c of cases) out[c.id] = v;
    setSelected(out);
  }

  return (
    <div className="cases-page">
      <h1 className="cases-title">Cases Management</h1>
      <div style={{overflowX:'auto'}}>
        <table className="table">
          <thead>
            <tr className="tr">
              <th className="th"><input type="checkbox" onChange={(e)=>toggleAll(e.target.checked)} /></th>
              <th className="th">Case</th>
              <th className="th">Location</th>
              <th className="th">Region</th>
              <th className="th">Priority</th>
              <th className="th">Status</th>
              <th className="th">Assigned</th>
              <th className="th">Opened</th>
              <th className="th">Actions</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((c)=> (
              <tr className="tr" key={c.id}>
                <td className="td"><input type="checkbox" checked={!!selected[c.id]} onChange={(e)=>setSelected({...selected,[c.id]:e.target.checked})} /></td>
                <td className="td"><strong>{c.id}</strong><div style={{color:'var(--text-secondary)'}}>{c.type}</div></td>
                <td className="td">{c.location}</td>
                <td className="td">{c.region}</td>
                <td className="td"><span className={`priority ${c.priority}`}>{c.priority}</span></td>
                <td className="td"><span className="status">{c.status.replace("_"," ")}</span></td>
                <td className="td">{c.assignedTo || "—"}</td>
                <td className="td">{new Date(c.timestamp).toLocaleString()}</td>
                <td className="td"><button className="btn secondary" onClick={()=>openCase(c.id)}>View</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {detail && (
        <CaseDetailModal detail={detail} onClose={()=>setDetail(null)} />
      )}
    </div>
  );
}

// Modal code is unchanged; reuse from prior version or request it again if needed.
function CaseDetailModal({ detail, onClose }: { detail: CaseDetail; onClose: ()=>void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e)=>e.stopPropagation()}>
        <header>
          <div>
            <h2>{detail.id} • {detail.type}</h2>
            <div style={{color:'var(--text-secondary)'}}>{detail.location} • {detail.region}</div>
          </div>
          <button className="btn secondary" onClick={onClose}>Close</button>
        </header>
        <div className="content">
          <div className="section">
            <h3>Timeline</h3>
            {detail.timeline?.map((t)=> (
              <div key={t.id}>
                <div>{new Date(t.timestamp).toLocaleString()}</div>
                <div style={{fontWeight:600}}>{t.title}</div>
                {t.description && <div className="text-secondary">{t.description}</div>}
              </div>
            ))}
          </div>
          <div className="section" style={{marginTop:12}}>
            <h3>Notes & Statements</h3>
            {detail.notes?.map((n)=> (
              <div key={n.id} style={{border:'1px solid var(--border-color)',borderRadius:8,padding:8,background:'var(--bg-tertiary)'}}>
                <div style={{display:'flex',justifyContent:'space-between'}}>
                  <strong>{n.kind === 'witness_statement' ? 'Witness' : 'Officer'} • {n.author}</strong>
                  <span className="text-secondary">{new Date(n.createdAt).toLocaleString()}</span>
                </div>
                <div>{n.text}</div>
              </div>
            ))}
          </div>
          <div className="section" style={{marginTop:12}}>
            <h3>Audit Logs</h3>
            {detail.audit?.map((a)=> (
              <div key={a.id}>
                <div className="text-secondary">{new Date(a.timestamp).toLocaleString()}</div>
                <div>{a.title}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
