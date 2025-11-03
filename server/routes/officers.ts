import { RequestHandler } from "express";
import type { Server as SocketIOServer } from "socket.io";

interface Officer {
  id: string;
  name: string;
  badge: string;
  status: "on_duty" | "off_duty" | "on_assignment";
  location: { lat: number; lng: number };
  currentCase?: string;
}

let io: SocketIOServer | null = null;
export function setOfficersIO(instance: SocketIOServer) {
  io = instance;
}

// Mock data
const officers: Officer[] = [
  {
    id: "OFF001",
    name: "John Smith",
    badge: "B2401",
    status: "on_duty",
    location: { lat: 40.7128, lng: -74.006 },
  },
  {
    id: "OFF002",
    name: "Sarah Johnson",
    badge: "B2402",
    status: "on_assignment",
    location: { lat: 40.758, lng: -73.9855 },
    currentCase: "CASE001",
  },
];

export const handleGetOfficers: RequestHandler = (req, res) => {
  try {
    const { status } = req.query;
    let filtered = [...officers];

    if (status) {
      filtered = filtered.filter((o) => o.status === status);
    }

    res.json({
      success: true,
      data: filtered,
      count: filtered.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to fetch officers",
    });
  }
};

export const handleAllocateOfficer: RequestHandler = (req, res) => {
  try {
    const { officerId, caseId } = req.body;

    if (!officerId || !caseId) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields",
      });
    }

    const officer = officers.find((o) => o.id === officerId);

    if (!officer) {
      return res.status(404).json({
        success: false,
        error: "Officer not found",
      });
    }

    officer.status = "on_assignment";
    officer.currentCase = caseId;

    // emit update
    io?.emit("officer:updated", officer);

    res.json({
      success: true,
      message: "Officer allocated successfully",
      data: officer,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to allocate officer",
    });
  }
};

export const handleUpdateOfficerLocation: RequestHandler = (req, res) => {
  try {
    const { id } = req.params;
    const { lat, lng } = req.body;
    const officer = officers.find((o) => o.id === id);
    if (!officer) return res.status(404).json({ success: false, error: "Officer not found" });
    if (typeof lat !== 'number' || typeof lng !== 'number') return res.status(400).json({ success: false, error: "Invalid coordinates" });
    officer.location = { lat, lng };
    io?.emit("officer:location", { id: officer.id, location: officer.location });
    res.json({ success: true, data: officer });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to update location" });
  }
};
