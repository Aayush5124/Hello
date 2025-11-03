import { RequestHandler } from "express";

interface Referral {
  id: string;
  caseId: string;
  type: "hospital" | "ngo" | "legal_aid";
  agency: string;
  status: "pending" | "acknowledged" | "completed";
  timestamp: string;
}

// Mock data
const referrals: Referral[] = [];

export const handleCreateReferral: RequestHandler = (req, res) => {
  try {
    const { caseId, type, agency } = req.body;

    if (!caseId || !type || !agency) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields",
      });
    }

    const validTypes = ["hospital", "ngo", "legal_aid"];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        error: "Invalid referral type",
      });
    }

    const newReferral: Referral = {
      id: `REF${Date.now()}`,
      caseId,
      type,
      agency,
      status: "pending",
      timestamp: new Date().toISOString(),
    };

    referrals.push(newReferral);

    res.status(201).json({
      success: true,
      message: "Referral created successfully",
      data: newReferral,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to create referral",
    });
  }
};

export const handleGetReferrals: RequestHandler = (req, res) => {
  try {
    res.json({ success: true, data: referrals, count: referrals.length });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to fetch referrals" });
  }
};

export const handleUpdateReferralStatus: RequestHandler = (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body as { status?: Referral["status"] };
    const r = referrals.find((x) => x.id === id);
    if (!r) return res.status(404).json({ success: false, error: "Referral not found" });
    if (!status || !["pending", "acknowledged", "completed"].includes(status)) return res.status(400).json({ success: false, error: "Invalid status" });
    r.status = status as Referral["status"];
    res.json({ success: true, data: r });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to update referral" });
  }
};
