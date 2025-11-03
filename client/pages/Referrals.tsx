import React, { useEffect, useState, useRef } from "react";
import "./PlaceholderPage.css";

type Referral = { id: string; caseId: string; type: string; agency: string; status: string; timestamp: string };

export default function Referrals() {
  const [caseId, setCaseId] = useState("");
  const [type, setType] = useState("hospital");
  const [agency, setAgency] = useState("");
  const [list, setList] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [autoRefresh, setAutoRefresh] = useState(false);
  const intervalRef = useRef<number | null>(null);

  const suggestions: Record<string, string[]> = {
    hospital: ["City Hospital", "St Marys Hospital", "General Hospital"],
    ngo: ["Hope NGO", "Citizen Support", "SafeHome"],
    legal_aid: ["Legal Aid Unit", "ProBono Lawyers", "Justice Center"],
  };

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`/api/referrals`);
      const json = await res.json();
      setList(json.data || []);
    } catch (e) {
      console.error(e);
      alert('Failed to load referrals');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (autoRefresh) {
      load();
      intervalRef.current = window.setInterval(() => load(), 10000);
    } else {
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    }
    return () => { if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; } };
  }, [autoRefresh]);

  function suggestAgency() {
    const opts = suggestions[type] || [];
    setAgency(opts[0] || "");
  }

  async function create() {
    if (!caseId || !agency) return alert('caseId and agency required');
    const res = await fetch(`/api/referrals/create`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caseId, type, agency }) });
    const json = await res.json();
    if (json.success) {
      setCaseId(''); setAgency(''); load();
      alert('Referral created');
    } else {
      alert(json.error || 'Failed to create referral');
    }
  }

  async function updateStatus(id: string, status: string) {
    const res = await fetch(`/api/referrals/${id}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    const json = await res.json();
    if (json.success) load();
  }

  async function bulkUpdateStatus(status: string) {
    const ids = Object.keys(selectedIds).filter((k) => selectedIds[k]);
    if (!ids.length) return alert('Select referrals to update');
    for (const id of ids) {
      await fetch(`/api/referrals/${id}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    }
    await load();
    setSelectedIds({});
    alert('Bulk update complete');
  }

  function exportCSV(all = true) {
    const rowsSource = all ? list : list.filter(r => selectedIds[r.id]);
    if (!rowsSource.length) return alert('No referrals to export');
    const rows = ["id,caseId,type,agency,status,timestamp", ...rowsSource.map(r => `${r.id},${r.caseId},${r.type},${r.agency},${r.status},${r.timestamp}`)];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `referrals_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function quickContact(r: Referral) {
    const subject = encodeURIComponent(`Referral ${r.id} - Case ${r.caseId}`);
    const body = encodeURIComponent(`Hello ${r.agency},%0A%0AWe have referred case ${r.caseId} to you. Please acknowledge and update status.%0A%0AThanks`);
    window.open(`mailto:info@${r.agency.replace(/\s+/g,'').toLowerCase()}.org?subject=${subject}&body=${body}`, '_blank');
  }

  function copyReferral(r: Referral) {
    const txt = `Referral ${r.id} | Case ${r.caseId} | ${r.type} | ${r.agency} | ${r.status}`;
    navigator.clipboard?.writeText(txt).then(() => alert('Copied to clipboard')).catch(() => alert('Copy failed'));
  }

  function toggleSelect(id: string, checked: boolean) {
    setSelectedIds((s) => ({ ...s, [id]: checked }));
  }

  function selectAll(checked: boolean) {
    const map: Record<string, boolean> = {};
    filtered.forEach((r) => (map[r.id] = checked));
    setSelectedIds(map);
  }

  const filtered = list.filter((r) => {
    if (filterType !== 'all' && r.type !== filterType) return false;
    if (filterStatus !== 'all' && r.status !== filterStatus) return false;
    if (query && !(r.id.toLowerCase().includes(query.toLowerCase()) || r.caseId.toLowerCase().includes(query.toLowerCase()) || r.agency.toLowerCase().includes(query.toLowerCase()))) return false;
    return true;
  });

  const stats = {
    total: list.length,
    pending: list.filter(r => r.status === 'pending').length,
    acknowledged: list.filter(r => r.status === 'acknowledged').length,
    completed: list.filter(r => r.status === 'completed').length,
  };

  return (
    <div className="placeholder-page">
      <div className="placeholder-content">
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div>
            <h1>Victim Support & Referrals</h1>
            <p>Coordinate with hospitals, NGOs, and legal aid services.</p>
          </div>
          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            <button className="btn" onClick={() => load()}>{loading ? 'Loading...' : 'Refresh'}</button>
            <label style={{display:'flex',alignItems:'center',gap:6}}><input type="checkbox" checked={autoRefresh} onChange={(e)=>setAutoRefresh(e.target.checked)} /> Auto-refresh</label>
            <button className="btn" onClick={()=>exportCSV(true)}>Export All</button>
            <button className="btn" onClick={()=>exportCSV(false)}>Export Selected</button>
            <input placeholder="Search id/case/agency" value={query} onChange={(e)=>setQuery(e.target.value)} style={{marginLeft:12,padding:6,borderRadius:6,border:'1px solid var(--border-color)'}} />
          </div>
        </div>

        <div style={{marginTop:20,display:'grid',gridTemplateColumns:'1fr 420px',gap:20,alignItems:'start'}}>
          <div>
            <div style={{background:'var(--bg-secondary)',padding:12,borderRadius:8,border:'1px solid var(--border-color)'}}>
              <h3>Create Referral</h3>
              <div style={{display:'grid',gap:8}}>
                <input placeholder="Case ID" value={caseId} onChange={(e)=>setCaseId(e.target.value)} />
                <select value={type} onChange={(e)=>setType(e.target.value)}>
                  <option value="hospital">Hospital</option>
                  <option value="ngo">NGO</option>
                  <option value="legal_aid">Legal Aid</option>
                </select>
                <div style={{display:'flex',gap:8}}>
                  <input placeholder="Agency name" value={agency} onChange={(e)=>setAgency(e.target.value)} style={{flex:1}} />
                  <button className="btn" onClick={suggestAgency}>Suggest</button>
                </div>
                <div style={{display:'flex',gap:8}}>
                  <button className="btn" onClick={create}>Create</button>
                  <button className="btn secondary" onClick={()=>{ setCaseId(''); setAgency(''); }}>Clear</button>
                </div>
              </div>
            </div>

            <div style={{marginTop:12}}>
              <h3>Recent Referrals</h3>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                <div className="text-secondary">Showing {filtered.length} of {list.length}</div>
                <div>
                  <select value={filterType} onChange={(e)=>setFilterType(e.target.value)} style={{marginRight:8}}>
                    <option value="all">All types</option>
                    <option value="hospital">Hospital</option>
                    <option value="ngo">NGO</option>
                    <option value="legal_aid">Legal Aid</option>
                  </select>
                  <select value={filterStatus} onChange={(e)=>setFilterStatus(e.target.value)}>
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="acknowledged">Acknowledged</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <div style={{display:'grid',gap:8}}>
                <div style={{display:'flex',gap:8,marginBottom:8}}>
                  <button className="btn" onClick={()=>bulkUpdateStatus('acknowledged')}>Bulk Acknowledge</button>
                  <button className="btn secondary" onClick={()=>bulkUpdateStatus('completed')}>Bulk Complete</button>
                  <button className="btn" onClick={()=>setSelectedIds({})}>Clear Selection</button>
                </div>

                {loading? <div>Loading...</div> : filtered.map(r => (
                  <div key={r.id} style={{background:'var(--bg-primary)',padding:10,borderRadius:8,border:'1px solid var(--border-color)',display:'flex',flexDirection:'column'}}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                      <div style={{display:'flex',alignItems:'center',gap:8}}>
                        <input type="checkbox" checked={!!selectedIds[r.id]} onChange={(e)=>toggleSelect(r.id, e.target.checked)} />
                        <strong>{r.id}</strong>
                      </div>
                      <span className="text-secondary">{new Date(r.timestamp).toLocaleString()}</span>
                    </div>
                    <div className="text-secondary" style={{marginTop:6}}>{r.type} • {r.agency} • case {r.caseId}</div>
                    <div style={{display:'flex',gap:8,marginTop:8}}>
                      <button className="btn" onClick={()=>updateStatus(r.id,'acknowledged')}>Acknowledge</button>
                      <button className="btn secondary" onClick={()=>updateStatus(r.id,'completed')}>Complete</button>
                      <button className="btn" onClick={()=>quickContact(r)}>Contact</button>
                      <button className="btn" onClick={()=>copyReferral(r)}>Copy</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div style={{background:'var(--bg-secondary)',padding:12,borderRadius:8,border:'1px solid var(--border-color)'}}>
              <h3>Support Directory</h3>
              <div style={{display:'grid',gap:8}}>
                <div style={{padding:8,background:'var(--bg-primary)',borderRadius:8}}>City Hospital — 24/7</div>
                <div style={{padding:8,background:'var(--bg-primary)',borderRadius:8}}>Hope NGO — Victim Support</div>
                <div style={{padding:8,background:'var(--bg-primary)',borderRadius:8}}>Legal Aid Unit</div>
              </div>
            </div>

            <div style={{marginTop:12}}>
              <h3>Analytics</h3>
              <div style={{display:'grid',gap:8}}>
                <div style={{padding:12,background:'var(--bg-primary)',borderRadius:8}}>Total referrals: {stats.total}</div>
                <div style={{padding:12,background:'var(--bg-primary)',borderRadius:8}}>Pending: {stats.pending} • Ack: {stats.acknowledged} • Completed: {stats.completed}</div>
                <div style={{display:'flex',gap:8,marginTop:8}}>
                  <button className="btn" onClick={()=>exportCSV(true)}>Export CSV</button>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
