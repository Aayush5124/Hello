import { useEffect, useRef, useState } from "react";
import "./Hotspots.css";
import { ChartContainer } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

declare global {
  interface Window {
    L: any;
  }
}

type Incident = {
  id: string;
  lat: number;
  lng: number;
  type: string;
  priority: "critical" | "high" | "medium" | "low";
  timestamp: string;
};

const REGION_COORDS: Record<string, { lat: number; lng: number }> = {
  Central: { lat: 40.7128, lng: -74.006 },
  North: { lat: 40.7769, lng: -73.9813 },
  South: { lat: 40.7003, lng: -73.987 },
  East: { lat: 40.73061, lng: -73.935242 },
  West: { lat: 40.741, lng: -74.03 },
};

function loadLeaflet(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return reject();
    if ((window as any).L) return resolve();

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
    script.onload = () => resolve();
    script.onerror = () => reject();
    document.body.appendChild(script);
  });
}

function randomAround(lat: number, lng: number, radius = 2000) {
  // radius in meters
  const r = radius / 111300; // degrees approx
  const u = Math.random();
  const v = Math.random();
  const w = r * Math.sqrt(u);
  const t = 2 * Math.PI * v;
  const dx = w * Math.cos(t);
  const dy = w * Math.sin(t);
  return { lat: lat + dy, lng: lng + dx };
}

export default function HotspotsPage() {
  const mapRef = useRef<any>(null);
  const layerRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [hoursWindow, setHoursWindow] = useState(24);
  const [predicting, setPredicting] = useState(false);
  const [showTraffic, setShowTraffic] = useState(false);
  const [showWeather, setShowWeather] = useState(false);
  const [routesLayer, setRoutesLayer] = useState<any>(null);
  const [mapRegion, setMapRegion] = useState<"city" | "india">("india");
  const [autoUpdates, setAutoUpdates] = useState(true);

  useEffect(() => {
    let mounted = true;
    loadLeaflet()
      .then(() => {
        if (!mounted) return;
        const L = window.L;
        const center = mapRegion === "india" ? [22.5937, 78.9629] : [40.7128, -74.006];
        const zoom = mapRegion === "india" ? 5 : 12;
        const map = L.map("hotspots-map", { zoomControl: true }).setView(center, zoom);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
        }).addTo(map);

        mapRef.current = map;
        layerRef.current = L.layerGroup().addTo(map);
        markersRef.current = [];

        // initial mock incidents
        const init: Incident[] = [];
        const types = ["Theft", "Assault", "Vandalism", "Robbery", "Hit and Run"];

        if (mapRegion === "india") {
          // generate incidents across India bounding box
          for (let i = 0; i < 60; i++) {
            const lat = 8 + Math.random() * 29; // 8..37
            const lng = 68 + Math.random() * 29; // 68..97
            init.push({
              id: `INC${Date.now()}${i}`,
              lat,
              lng,
              type: types[Math.floor(Math.random() * types.length)],
              priority: Math.random() > 0.85 ? "critical" : Math.random() > 0.7 ? "high" : Math.random() > 0.4 ? "medium" : "low",
              timestamp: new Date(Date.now() - Math.random() * 1000 * 60 * 60 * 72).toISOString(),
            });
          }
        } else {
          for (let i = 0; i < 30; i++) {
            const region = Object.keys(REGION_COORDS)[i % Object.keys(REGION_COORDS).length];
            const base = REGION_COORDS[region];
            const p = randomAround(base.lat, base.lng, 3000 + Math.random() * 4000);
            init.push({
              id: `INC${Date.now()}${i}`,
              lat: p.lat,
              lng: p.lng,
              type: types[Math.floor(Math.random() * types.length)],
              priority: Math.random() > 0.85 ? "critical" : Math.random() > 0.7 ? "high" : Math.random() > 0.4 ? "medium" : "low",
              timestamp: new Date(Date.now() - Math.random() * 1000 * 60 * 60 * 48).toISOString(),
            });
          }
        }
        setIncidents(init);
      })
      .catch(() => {
        console.warn("Failed to load Leaflet from CDN");
      });

    return () => {
      mounted = false;
      if (mapRef.current) mapRef.current.remove();
    };
  }, []);

  useEffect(() => {
    // render incidents on map
    const L = window.L;
    if (!mapRef.current || !layerRef.current || !L) return;
    layerRef.current.clearLayers();
    markersRef.current = [];

    const filtered = incidents.filter((inc) => {
      const hours = (Date.now() - new Date(inc.timestamp).getTime()) / (1000 * 60 * 60);
      return hours <= hoursWindow;
    });

    filtered.forEach((inc) => {
      const color = inc.priority === "critical" ? "#ff3b30" : inc.priority === "high" ? "#ff8a00" : inc.priority === "medium" ? "#ffd60a" : "#34d399";
      const marker = L.circleMarker([inc.lat, inc.lng], {
        radius: inc.priority === "critical" ? 9 : inc.priority === "high" ? 7 : inc.priority === "medium" ? 5 : 4,
        color: color,
        fillColor: color,
        fillOpacity: 0.6,
        weight: 1,
      }).bindPopup(`<strong>${inc.type}</strong><br/>Priority: ${inc.priority}<br/>${new Date(inc.timestamp).toLocaleString()}`);
      marker.addTo(layerRef.current);
      markersRef.current.push(marker);
    });

    // heat-ish circles: compute density by clustering nearby points and draw semi-transparent circles
    const clusters: { lat: number; lng: number; weight: number }[] = [];
    const radiusMeters = 800;
    filtered.forEach((pt) => {
      let found = false;
      for (const c of clusters) {
        const dx = (c.lat - pt.lat) * 111300;
        const dy = (c.lng - pt.lng) * 111300 * Math.cos((c.lat * Math.PI) / 180);
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < radiusMeters) {
          c.lat = (c.lat * c.weight + pt.lat) / (c.weight + 1);
          c.lng = (c.lng * c.weight + pt.lng) / (c.weight + 1);
          c.weight += 1;
          found = true;
          break;
        }
      }
      if (!found) clusters.push({ lat: pt.lat, lng: pt.lng, weight: 1 });
    });

    clusters.forEach((c) => {
      const intensity = Math.min(1, c.weight / 8);
      const radius = 100 + intensity * 500; // meters
      const color = `rgba(255, ${Math.round(200 - intensity * 200)}, 0, ${0.12 + intensity * 0.28})`;
      L.circle([c.lat, c.lng], { radius, color: color, fillColor: color, fillOpacity: 0.35, weight: 0 }).addTo(layerRef.current);
    });

  }, [incidents, hoursWindow]);

  // simple prediction: find clusters and return top N hotspots
  function predictHotspots() {
    setPredicting(true);
    setTimeout(() => {
      const map = mapRef.current;
      if (!map) return setPredicting(false);
      // find clusters again but with all incidents
      const pts = incidents;
      const clusters: { lat: number; lng: number; weight: number }[] = [];
      const radiusMeters = 1000;
      pts.forEach((pt) => {
        let found = false;
        for (const c of clusters) {
          const dx = (c.lat - pt.lat) * 111300;
          const dy = (c.lng - pt.lng) * 111300 * Math.cos((c.lat * Math.PI) / 180);
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < radiusMeters) {
            c.lat = (c.lat * c.weight + pt.lat) / (c.weight + 1);
            c.lng = (c.lng * c.weight + pt.lng) / (c.weight + 1);
            c.weight += 1;
            found = true;
            break;
          }
        }
        if (!found) clusters.push({ lat: pt.lat, lng: pt.lng, weight: 1 });
      });

      // sort clusters
      clusters.sort((a, b) => b.weight - a.weight);
      const top = clusters.slice(0, 6);

      // draw highlighted hotspots and patrol route
      const L = window.L;
      top.forEach((t, idx) => {
        const color = ["#ff3b30", "#ff6b00", "#ff9f00", "#ffd60a", "#9ae66e", "#60a5fa"][idx % 6];
        L.circle([t.lat, t.lng], { radius: 200 + t.weight * 120, color, fillColor: color, fillOpacity: 0.25, weight: 2 }).addTo(layerRef.current);
        L.marker([t.lat, t.lng], { title: `Hotspot ${idx + 1}` }).bindPopup(`<strong>Predicted Hotspot ${idx + 1}</strong><br/>Score: ${t.weight}`).addTo(layerRef.current);
      });

      // patrol route simple: connect hotspots in order
      if (routesLayer) {
        try { map.removeLayer(routesLayer); } catch (e) {}
      }
      const latlngs = top.map((t) => [t.lat, t.lng]);
      const poly = L.polyline(latlngs, { color: "#06b6d4", weight: 3, dashArray: "6" }).addTo(map);
      setRoutesLayer(poly);

      setPredicting(false);
    }, 700);
  }

  // simulate adding live incident
  function simulateIncident() {
    const types = ["Theft", "Assault", "Robbery", "Vandalism"];
    if (mapRegion === "india") {
      const lat = 8 + Math.random() * 29;
      const lng = 68 + Math.random() * 29;
      const inc: Incident = { id: `INC${Date.now()}`, lat, lng, type: types[Math.floor(Math.random() * types.length)], priority: Math.random() > 0.85 ? "critical" : Math.random() > 0.6 ? "high" : "medium", timestamp: new Date().toISOString() };
      setIncidents((s) => [inc, ...s]);
    } else {
      const regions = Object.keys(REGION_COORDS);
      const r = regions[Math.floor(Math.random() * regions.length)];
      const base = REGION_COORDS[r];
      const p = randomAround(base.lat, base.lng, 5000);
      const inc: Incident = {
        id: `INC${Date.now()}`,
        lat: p.lat,
        lng: p.lng,
        type: types[Math.floor(Math.random() * types.length)],
        priority: Math.random() > 0.85 ? "critical" : Math.random() > 0.6 ? "high" : "medium",
        timestamp: new Date().toISOString(),
      };
      setIncidents((s) => [inc, ...s]);
    }
  }

  // auto updates
  useEffect(()=>{
    if (!autoUpdates) return;
    const id = setInterval(()=>{
      simulateIncident();
    }, 30000);
    return ()=>clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[autoUpdates,mapRegion]);

  // chart data: incidents per hour
  const chartData = (() => {
    const buckets: Record<string, number> = {};
    const now = Date.now();
    for (let i = 0; i < 12; i++) {
      const key = `${12 - i}h`;
      buckets[key] = 0;
    }
    incidents.forEach((inc) => {
      const hours = Math.floor((now - new Date(inc.timestamp).getTime()) / (1000 * 60 * 60));
      const bucket = `${hours}h`;
      const label = Object.keys(buckets).includes(bucket) ? bucket : "12h";
      buckets[label] = (buckets[label] || 0) + 1;
    });
    return Object.entries(buckets).map(([k, v]) => ({ name: k, incidents: v })).reverse();
  })();

  return (
    <div className="hotspots-page">
      <div className="hotspots-header">
        <h1>Crime Hotspots & Predictions</h1>
        <p className="subtitle">Interactive map with predicted crime hotspots and optimal patrol routes.</p>
        <div className="hotspots-actions">
          <button className="btn" onClick={() => simulateIncident()}>Simulate Incident</button>
          <button className="btn" onClick={() => predictHotspots()} disabled={predicting}>{predicting?"Predicting...":"Predict Hotspots"}</button>
          <label className="toggle"><input type="checkbox" checked={showTraffic} onChange={(e)=>setShowTraffic(e.target.checked)} /> Traffic</label>
          <label className="toggle"><input type="checkbox" checked={showWeather} onChange={(e)=>setShowWeather(e.target.checked)} /> Weather</label>
          <label className="toggle">Region: <select value={mapRegion} onChange={(e)=>{ const v = e.target.value as any; setMapRegion(v); if (mapRef.current) { if (v === 'india') mapRef.current.setView([22.5937,78.9629], 5); else mapRef.current.setView([40.7128,-74.006],12); } }}>{mapRegion === 'india' ? 'India' : 'City'}</select></label>
          <label className="toggle"><input type="checkbox" checked={autoUpdates} onChange={(e)=>setAutoUpdates(e.target.checked)} /> Auto updates</label>
          <div className="slider"><label>Time window: last {hoursWindow}h</label><input type="range" min={1} max={72} value={hoursWindow} onChange={(e)=>setHoursWindow(Number(e.target.value))} /></div>
        </div>
      </div>

      <div className="hotspots-body">
        <div id="hotspots-map" className="hotspots-map" />

        <div className="hotspots-side">
          <div className="section">
            <h3>Recent Incidents</h3>
            <div className="inc-list">
              {incidents.slice(0, 10).map((it) => (
                <div key={it.id} className="inc-item">
                  <div className="inc-type">{it.type}</div>
                  <div className="inc-meta">{new Date(it.timestamp).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="section" style={{marginTop:12}}>
            <h3>Incidents (Last 12 buckets)</h3>
            <ChartContainer id="hotspot-chart" config={{ incidents: { label: "Incidents" } }}>
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={chartData as any}>
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="incidents" stroke="#06b6d4" strokeWidth={2} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>

        </div>
      </div>
    </div>
  );
}
