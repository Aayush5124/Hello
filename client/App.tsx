import "./global.css";
import "./styles/app.css";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Cases from "./pages/Cases";
import Hotspots from "./pages/Hotspots";
import Officers from "./pages/Officers";
import Alerts from "./pages/Alerts";
import Referrals from "./pages/Referrals";
import NotFound from "./pages/NotFound";

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/cases" element={<Cases />} />
        <Route path="/hotspots" element={<Hotspots />} />
        <Route path="/officers" element={<Officers />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/referrals" element={<Referrals />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  </BrowserRouter>
);

createRoot(document.getElementById("root")!).render(<App />);
