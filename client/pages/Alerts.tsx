import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import "./Alerts.css";

type AlertItem = {
  id: string;
  caseId: string;
  message: string;
  booths: string[];
  timestamp: string;
  acknowledged: boolean;
};

type Booth = { id: string; name: string; location: { lat: number; lng: number }; zone?: string };

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [booths, setBooths] = useState("");
  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);
  const [boothList, setBoothList] = useState<Booth[]>([]);
  const [nearestBooths, setNearestBooths] = useState<Booth[]>([]);
  const mapRef = useRef<any>(null);
  const layerRef = useRef<any>(null);
  const boothLayerRef = useRef<any>(null);
  const socketRef = useRef<any>(null);

  async function load() {
    setLoading(true);
    const [alertsRes, boothsRes] = await Promise.all([fetch(`/api/alerts`), fetch(`/api/booths`)]);
    const ajson = await alertsRes.json();
    const bjson = await boothsRes.json();
    setAlerts(ajson.data || []);
    setBoothList(bjson.data || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    const sock = io();
    socketRef.current = sock;
    sock.on("connect", () => console.log("alerts socket", sock.id));
    sock.on("panicAlert", (data: any) => {
      setAlerts((s) => [{ id: `PANIC${Date.now()}`, caseId: "PANIC", message: `Panic at booth ${data.boothId || "unknown"}`, booths: data.boothId ? [data.boothId] : [], timestamp: new Date().toISOString(), acknowledged: false } as any, ...s]);
      // show panic location on map
      if (mapRef.current && data.location) {
        try {
          mapRef.current.setView([data.location.lat, data.location.lng], 14);
          const L = (window as any).L;
          const m = L.circleMarker([data.location.lat, data.location.lng], { radius: 10, color: "#ff0000", fillOpacity: 0.9 }).bindPopup(`<strong>Panic</strong><br/>Booth: ${data.boothId || "-"}`);
          m.addTo(layerRef.current);
        } catch (e) {}
      }
      alert(`Panic alert: booth ${data.boothId}`);
    });

    sock.on("newCaseAlert", (data: any) => {
      setAlerts((s) => [data as AlertItem, ...s]);
    });

    return () => { sock.disconnect(); };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async function () {
      if (typeof window === "undefined") return;
      if ((window as any).L) return initMap((window as any).L);

      const cssId = "leaflet-css";
      if (!document.getElementById(cssId)) {
        const link = document.createElement("link");
        link.id = cssId;
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);
      }
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.async = true;
      script.onload = () => mounted && initMap((window as any).L);
      document.body.appendChild(script);
    })();

    function initMap(L: any) {
      if (!mounted) return;
      const map = L.map("alerts-map").setView([22.5937, 78.9629], 5);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: '' }).addTo(map);
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      boothLayerRef.current = L.layerGroup().addTo(map);
      renderMarkers();
      renderBooths();
    }

    function renderMarkers() {
      const L = (window as any).L;
      if (!L || !layerRef.current) return;
      layerRef.current.clearLayers();
      alerts.forEach((a, idx) => {
        const loc = getAlertLocation(a, idx);
        const color = a.acknowledged ? "#64748b" : "#ef4444";
        const marker = L.circleMarker([loc.lat, loc.lng], { radius: 8, color, fillColor: color, fillOpacity: 0.7 }).bindPopup(`<strong>${a.caseId}</strong><br/>${a.message}<br/>${new Date(a.timestamp).toLocaleString()}`);
        marker.addTo(layerRef.current);
        marker.on("click", () => setSelectedAlert(a));
      });
    }

    function renderBooths() {
      const L = (window as any).L;
      if (!L || !boothLayerRef.current) return;
      boothLayerRef.current.clearLayers();
      boothList.forEach((b) => {
        const marker = L.circleMarker([b.location.lat, b.location.lng], { radius: 6, color: "#1e90ff", fillColor: "#1e90ff", fillOpacity: 0.9 }).bindPopup(`<strong>${b.name}</strong><br/>${b.id}`);
        marker.addTo(boothLayerRef.current);
        marker.on("click", () => {
          mapRef.current?.setView([b.location.lat, b.location.lng], 13);
        });
      });
    }

    function getAlertLocation(a: AlertItem, idx: number) {
      // if alert references booths and we have booth data, average booth locations
      if (a.booths && a.booths.length && boothList.length) {
        const locs = a.booths.map((id) => boothList.find((b) => b.id === id)).filter(Boolean) as Booth[];
        if (locs.length) {
          const avg = locs.reduce((acc, cur) => ({ lat: acc.lat + cur.location.lat, lng: acc.lng + cur.location.lng }), { lat: 0, lng: 0 });
          return { lat: avg.lat / locs.length, lng: avg.lng / locs.length };
        }
      }
      // fallback deterministic location for demo
      const lat = 8 + (idx % 30) * 0.8;
      const lng = 68 + (idx % 20) * 1.2;
      return { lat, lng };
    }

    renderMarkers();
    renderBooths();
    return () => { mounted = false; try { mapRef.current?.remove(); } catch (e) {} };
  }, [alerts, boothList]);

  async function dispatchAlert() {
    if (!message) return alert("Enter message");
    const boothsArr = booths.split(",").map((s) => s.trim()).filter(Boolean);
    const res = await fetch(`/api/alerts/dispatch`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caseId: `CASE${Date.now()}`, message, booths: boothsArr }) });
    const json = await res.json();
    if (json.success) {
      setAlerts((s) => [json.data, ...s]);
      setMessage("");
      setBooths("");
      alert("Alert dispatched");
    }
  }

  async function triggerPanic() {
    const boothId = prompt("Booth id:", boothList.length ? boothList[0].id : "BOOTH_MUM_1");
    if (!boothId) return;
    const b = boothList.find((x) => x.id === boothId);
    const loc = b ? b.location : { lat: 28 + Math.random() * 10, lng: 77 + Math.random() * 10 };
    await fetch(`/api/panic`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ boothId, location: loc }) });
    socketRef.current?.emit("panic_alert", { boothId, location: loc });
    alert("Panic triggered");
  }

  function dispatchNearest(alert: AlertItem) {
    fetch(`/api/officers`).then((r) => r.json()).then((j) => {
      const officers = j.data || [];
      if (!officers.length) return alert('No officers available');
      const idx = alerts.findIndex((a) => a.id === alert.id);
      const latlng = getAlertLocation(alert, idx);
      function dist(a: any) { return Math.hypot(a.location.lat - latlng.lat, a.location.lng - latlng.lng); }
      officers.sort((a: any, b: any) => dist(a) - dist(b));
      const chosen = officers[0];
      if (!chosen) return alert('No officer found');
      fetch('/api/officers/allocate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ officerId: chosen.id, caseId: alert.caseId }) })
        .then((r) => r.json()).then((jj) => { if (jj.success) alert(`Dispatched ${chosen.name} (${chosen.id}) to ${alert.caseId}`); });
    });
  }

  function showNearestFor(alert: AlertItem) {
    const idx = alerts.findIndex((a) => a.id === alert.id);
    const latlng = getAlertLocation(alert, idx);
    const boothsWithDist = boothList.map((b) => ({ ...b, dist: Math.hypot(b.location.lat - latlng.lat, b.location.lng - latlng.lng) }));
    boothsWithDist.sort((a, b) => a.dist - b.dist);
    setNearestBooths(boothsWithDist.slice(0, 6));
    if (mapRef.current && boothsWithDist.length) {
      mapRef.current.setView([boothsWithDist[0].location.lat, boothsWithDist[0].location.lng], 12);
    }
  }

  function focusBooth(b: Booth) {
    if (mapRef.current) mapRef.current.setView([b.location.lat, b.location.lng], 13);
  }

  function joinBoothRoom(b: Booth) {
    socketRef.current?.emit('join_booth', b.id);
    alert(`Joined room for ${b.id}`);
  }

  return (
    <div className="alerts-page">
      <div className="alerts-header">
        <h1>Alerts & Panic Responses</h1>
        <p className="subtitle">Live alerts, panic triggers and dispatch coordination</p>
        <div className="alerts-actions">
          <button className="btn" onClick={() => load()}>{loading ? "Loading..." : "Refresh"}</button>
          <button className="btn" onClick={() => triggerPanic()}>Trigger Panic</button>
        </div>
      </div>

      <div className="alerts-body">
        <div id="alerts-map" className="alerts-map" />

        <div className="alerts-side">
          <div className="section">
            <h3>Dispatch Alert</h3>
            <input placeholder="Message" value={message} onChange={(e) => setMessage(e.target.value)} />
            <input placeholder="Booths (comma)" value={booths} onChange={(e) => setBooths(e.target.value)} />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="btn" onClick={dispatchAlert}>Dispatch</button>
              <button className="btn secondary" onClick={() => { setMessage(''); setBooths(''); }}>Clear</button>
            </div>
          </div>

          <div className="section" style={{ marginTop: 12 }}>
            <h3>Nearby Booths</h3>
            <div className="booth-list">
              {nearestBooths.length ? nearestBooths.map((b) => (
                <div key={b.id} className="booth-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{b.name}</strong>
                    <span className="text-secondary">{b.zone || ''}</span>
                  </div>
                  <div className="text-secondary">{b.id}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                    <button className="btn" onClick={() => focusBooth(b)}>Show on map</button>
                    <button className="btn secondary" onClick={() => joinBoothRoom(b)}>Join Booth</button>
                  </div>
                </div>
              )) : <div className="text-secondary">Select an alert and click &quot;View&quot; to see nearest booths</div>}
            </div>
          </div>

          <div className="section" style={{ marginTop: 12 }}>
            <h3>Recent Alerts</h3>
            <div className="alert-list">
              {alerts.map((a) => (
                <div key={a.id} className="alert-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{a.caseId}</strong>
                    <span className="text-secondary">{new Date(a.timestamp).toLocaleString()}</span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>{a.message}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                    <button className="btn secondary" onClick={() => { setSelectedAlert(a); showNearestFor(a); }}>View</button>
                    <button className="btn" onClick={() => dispatchNearest(a)}>Dispatch Nearest</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedAlert && (
            <div className="section" style={{ marginTop: 12 }}>
              <h3>Selected Alert</h3>
              <div><strong>{selectedAlert.caseId}</strong></div>
              <div className="text-secondary">{selectedAlert.message}</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button className="btn" onClick={() => dispatchNearest(selectedAlert)}>Dispatch Nearest</button>
                <button className="btn secondary" onClick={() => { setSelectedAlert(null); setNearestBooths([]); }}>Close</button>
              </div>
              {selectedAlert.booths && selectedAlert.booths.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <h4>Referenced Booths</h4>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {selectedAlert.booths.map((id) => {
                      const b = boothList.find((x) => x.id === id);
                      return (
                        <div key={id} style={{ padding: 6, background: 'var(--bg-primary)', borderRadius: 6 }}>
                          <strong>{b ? b.name : id}</strong>
                          <div className="text-secondary">{b ? `${b.location.lat.toFixed(3)}, ${b.location.lng.toFixed(3)}` : ''}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
