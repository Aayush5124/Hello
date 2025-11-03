import { RequestHandler } from "express";

interface Alert {
  id: string;
  caseId: string;
  message: string;
  booths: string[];
  timestamp: string;
  acknowledged: boolean;
}

interface Booth {
  id: string;
  name: string;
  location: { lat: number; lng: number };
  zone?: string;
}

// Mock data
const alerts: Alert[] = [];

const booths: Booth[] = [
  { id: "BOOTH_MUM_1", name: "Mumbai Booth 1", location: { lat: 19.076, lng: 72.8777 }, zone: "Mumbai" },
  { id: "BOOTH_MUM_2", name: "Mumbai Booth 2", location: { lat: 19.11, lng: 72.88 }, zone: "Mumbai" },
  { id: "BOOTH_DEL_1", name: "Delhi Booth 1", location: { lat: 28.7041, lng: 77.1025 }, zone: "Delhi" },
  { id: "BOOTH_BLR_1", name: "Bengaluru Booth 1", location: { lat: 12.9716, lng: 77.5946 }, zone: "Bengaluru" },
  { id: "BOOTH_KOL_1", name: "Kolkata Booth 1", location: { lat: 22.5726, lng: 88.3639 }, zone: "Kolkata" },
  { id: "BOOTH_CHN_1", name: "Chennai Booth 1", location: { lat: 13.0827, lng: 80.2707 }, zone: "Chennai" },
  { id: "BOOTH_HYD_1", name: "Hyderabad Booth 1", location: { lat: 17.385, lng: 78.4867 }, zone: "Hyderabad" },
  { id: "BOOTH_AHMD_1", name: "Ahmedabad Booth 1", location: { lat: 23.0225, lng: 72.5714 }, zone: "Ahmedabad" },
];

export const handleGetBooths: RequestHandler = (req, res) => {
  try {
    res.json({ success: true, data: booths, count: booths.length });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to fetch booths" });
  }
};

export const handleGetAlerts: RequestHandler = (req, res) => {
  try {
    res.json({
      success: true,
      data: alerts,
      count: alerts.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to fetch alerts" });
  }
};

export const handleDispatchAlert: RequestHandler = (req, res) => {
  try {
    const { caseId, message, booths: boothArr } = req.body;

    if (!caseId || !message || !boothArr || !Array.isArray(boothArr)) {
      return res.status(400).json({ success: false, error: "Missing or invalid required fields" });
    }

    // validate booths (silently ignore unknown)
    const validBooths = boothArr.filter((b: string) => booths.find((x) => x.id === b));

    const newAlert: Alert = {
      id: `ALERT${Date.now()}`,
      caseId,
      message,
      booths: validBooths,
      timestamp: new Date().toISOString(),
      acknowledged: false,
    };

    alerts.unshift(newAlert);

    res.status(201).json({ success: true, message: "Alert dispatched successfully", data: newAlert });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to dispatch alert" });
  }
};
