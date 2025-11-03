import { RequestHandler } from "express";

interface PanicAlert {
  id: string;
  boothId: string;
  location: { lat: number; lng: number };
  timestamp: string;
  status: "active" | "resolved";
}

// Mock data
const panicAlerts: PanicAlert[] = [];

export const handlePanicAlert: RequestHandler = (req, res) => {
  try {
    const { boothId, location } = req.body;

    if (!boothId || !location || !location.lat || !location.lng) {
      return res.status(400).json({
        success: false,
        error: "Missing or invalid required fields",
      });
    }

    const newPanicAlert: PanicAlert = {
      id: `PANIC${Date.now()}`,
      boothId,
      location,
      timestamp: new Date().toISOString(),
      status: "active",
    };

    panicAlerts.push(newPanicAlert);

    res.status(201).json({
      success: true,
      message: "Panic alert received",
      data: newPanicAlert,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to process panic alert",
    });
  }
};
