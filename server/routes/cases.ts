import { RequestHandler } from "express";
import type { Server as SocketIOServer } from "socket.io";
import {
  Case,
  CaseDetail,
  EvidenceItem,
  NoteItem,
  TimelineEvent,
} from "@shared/api";

let io: SocketIOServer | null = null;
export function setCasesIO(instance: SocketIOServer) {
  io = instance;
}

// In-memory store (replace with MySQL in production)
const cases: Case[] = [
  {
    id: "CASE001",
    type: "Armed Robbery",
    location: "Downtown Mall",
    region: "Central",
    priority: "critical",
    status: "in_progress",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    description: "Armed robbery in progress at downtown mall",
    assignedTo: "OFF002",
  },
  {
    id: "CASE002",
    type: "Theft",
    location: "Central Station",
    region: "Central",
    priority: "high",
    status: "assigned",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 28).toISOString(),
    description: "Retail theft incident",
    assignedTo: "OFF001",
    resolvedAt: null,
  },
  {
    id: "CASE003",
    type: "Vandalism",
    location: "Park Avenue",
    region: "West",
    priority: "low",
    status: "resolved",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    description: "Graffiti on public property",
    assignedTo: "OFF003",
    resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  },
];

const evidenceByCase = new Map<string, EvidenceItem[]>();
const notesByCase = new Map<string, NoteItem[]>();
const timelineByCase = new Map<string, TimelineEvent[]>();
const auditByCase = new Map<string, TimelineEvent[]>();

function ensureCaseMaps(caseId: string) {
  if (!evidenceByCase.has(caseId)) evidenceByCase.set(caseId, []);
  if (!notesByCase.has(caseId)) notesByCase.set(caseId, []);
  if (!timelineByCase.has(caseId)) timelineByCase.set(caseId, []);
  if (!auditByCase.has(caseId)) auditByCase.set(caseId, []);
}

function pushTimeline(caseId: string, event: TimelineEvent) {
  ensureCaseMaps(caseId);
  timelineByCase.get(caseId)!.push(event);
}
function pushAudit(caseId: string, event: TimelineEvent) {
  ensureCaseMaps(caseId);
  auditByCase.get(caseId)!.push(event);
}

function authCheckSignature(str: string) {
  // Simple deterministic authenticity check stub
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  const score = 50 + (hash % 51); // 50-100
  const flags: string[] = [];
  if (score < 60) flags.push("low_confidence");
  if (score >= 60 && score < 75) flags.push("needs_review");
  if (score > 95) flags.push("high_confidence");
  return { score, flags };
}

export const handleGetCases: RequestHandler = (req, res) => {
  try {
    const { priority, status, assigned, region, q } = req.query;
    let filtered = [...cases];

    if (priority) filtered = filtered.filter((c) => c.priority === priority);
    if (status) filtered = filtered.filter((c) => c.status === status);
    if (assigned) {
      if (assigned === "unassigned") filtered = filtered.filter((c) => !c.assignedTo);
      else filtered = filtered.filter((c) => c.assignedTo === assigned);
    }
    if (region) filtered = filtered.filter((c) => c.region === region);
    if (q && typeof q === "string" && q.trim()) {
      const term = q.trim().toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.id.toLowerCase().includes(term) ||
          c.type.toLowerCase().includes(term) ||
          c.location.toLowerCase().includes(term) ||
          c.description.toLowerCase().includes(term),
      );
    }

    res.json({ success: true, data: filtered, count: filtered.length });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to fetch cases" });
  }
};

export const handleGetCaseById: RequestHandler = (req, res) => {
  try {
    const { id } = req.params;
    const c = cases.find((x) => x.id === id);
    if (!c) return res.status(404).json({ success: false, error: "Case not found" });
    ensureCaseMaps(id);
    const detail: CaseDetail = {
      ...c,
      evidence: evidenceByCase.get(id)!,
      notes: notesByCase.get(id)!,
      timeline: timelineByCase.get(id)!,
      audit: auditByCase.get(id)!,
    };
    res.json({ success: true, data: detail });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to fetch case" });
  }
};

export const handleCreateCase: RequestHandler = (req, res) => {
  try {
    const { type, location, priority, description, region, assignedTo } = req.body;
    if (!type || !location || !priority || !region) {
      return res.status(400).json({ success: false, error: "Missing required fields" });
    }

    const newCase: Case = {
      id: `CASE${Date.now()}`,
      type,
      location,
      region,
      priority,
      status: "new",
      timestamp: new Date().toISOString(),
      description: description || "",
      assignedTo: assignedTo || null,
    };

    cases.push(newCase);
    ensureCaseMaps(newCase.id);

    const createdEvent: TimelineEvent = {
      id: `EVT${Date.now()}`,
      caseId: newCase.id,
      type: "created",
      title: "Case created",
      description: `${newCase.type} at ${newCase.location}`,
      timestamp: new Date().toISOString(),
      meta: { priority: newCase.priority, region: newCase.region },
    };
    pushTimeline(newCase.id, createdEvent);
    pushAudit(newCase.id, { ...createdEvent, id: `AUD${Date.now()}`, type: "audit" });

    io?.emit("case:created", newCase);

    res.status(201).json({ success: true, message: "Case created successfully", data: newCase });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to create case" });
  }
};

export const handleAddEvidence: RequestHandler = (req, res) => {
  try {
    const { id } = req.params;
    const c = cases.find((x) => x.id === id);
    if (!c) return res.status(404).json({ success: false, error: "Case not found" });
    ensureCaseMaps(id);

    const { kind, name, url, dataUrl, holder } = req.body as Partial<EvidenceItem> & { holder?: string };
    if (!kind || !name) {
      return res.status(400).json({ success: false, error: "Missing required fields" });
    }

    const raw = (dataUrl || url || name) as string;
    const { score, flags } = authCheckSignature(raw);

    const item: EvidenceItem = {
      id: `EVID${Date.now()}`,
      caseId: id,
      kind,
      name,
      url,
      dataUrl,
      uploadedAt: new Date().toISOString(),
      authenticityScore: score,
      authenticityFlags: flags,
      chainOfCustody: [
        { holder: holder || "system", timestamp: new Date().toISOString(), action: "uploaded" },
      ],
    };
    evidenceByCase.get(id)!.push(item);

    const evt: TimelineEvent = {
      id: `EVT${Date.now()}`,
      caseId: id,
      type: "evidence_added",
      title: `Evidence added: ${name}`,
      timestamp: new Date().toISOString(),
      meta: { kind, authenticityScore: score },
    };
    pushTimeline(id, evt);
    pushAudit(id, { ...evt, id: `AUD${Date.now()}`, type: "audit" });

    io?.emit("case:evidence", { caseId: id, evidence: item });

    res.status(201).json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to add evidence" });
  }
};

export const handleAddNote: RequestHandler = (req, res) => {
  try {
    const { id } = req.params;
    const c = cases.find((x) => x.id === id);
    if (!c) return res.status(404).json({ success: false, error: "Case not found" });
    ensureCaseMaps(id);

    const { author, text, kind } = req.body as Partial<NoteItem>;
    if (!author || !text || !kind) {
      return res.status(400).json({ success: false, error: "Missing required fields" });
    }

    const note: NoteItem = {
      id: `NOTE${Date.now()}`,
      caseId: id,
      author,
      text,
      createdAt: new Date().toISOString(),
      kind,
    };
    notesByCase.get(id)!.push(note);

    const evt: TimelineEvent = {
      id: `EVT${Date.now()}`,
      caseId: id,
      type: "note_added",
      title: `${kind === "witness_statement" ? "Witness statement" : "Officer note"} added`,
      timestamp: new Date().toISOString(),
      meta: { author },
    };
    pushTimeline(id, evt);
    pushAudit(id, { ...evt, id: `AUD${Date.now()}`, type: "audit" });

    res.status(201).json({ success: true, data: note });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to add note" });
  }
};

export const handleBatchAction: RequestHandler = (req, res) => {
  try {
    const { ids, action, assignee } = req.body as {
      ids: string[];
      action: "escalate" | "assign" | "reopen";
      assignee?: string;
    };

    if (!ids || !Array.isArray(ids) || ids.length === 0 || !action) {
      return res.status(400).json({ success: false, error: "Invalid batch request" });
    }

    const affected: Case[] = [];

    ids.forEach((id) => {
      const c = cases.find((x) => x.id === id);
      if (!c) return;

      if (action === "escalate") {
        const order: Case["priority"][] = ["low", "medium", "high", "critical"];
        const idx = order.indexOf(c.priority);
        c.priority = order[Math.min(idx + 1, order.length - 1)];
        pushAudit(id, {
          id: `AUD${Date.now()}`,
          caseId: id,
          type: "audit",
          title: "Priority escalated",
          timestamp: new Date().toISOString(),
          meta: { to: c.priority },
        });
      } else if (action === "assign") {
        if (!assignee) return;
        c.assignedTo = assignee;
        c.status = c.status === "new" ? "assigned" : c.status;
        pushTimeline(id, {
          id: `EVT${Date.now()}`,
          caseId: id,
          type: "assignment",
          title: `Assigned to ${assignee}`,
          timestamp: new Date().toISOString(),
        });
        pushAudit(id, {
          id: `AUD${Date.now()}`,
          caseId: id,
          type: "audit",
          title: `Assigned to ${assignee}`,
          timestamp: new Date().toISOString(),
        });
      } else if (action === "reopen") {
        c.status = "in_progress";
        c.resolvedAt = null;
        pushTimeline(id, {
          id: `EVT${Date.now()}`,
          caseId: id,
          type: "status_change",
          title: "Case re-opened",
          timestamp: new Date().toISOString(),
        });
        pushAudit(id, {
          id: `AUD${Date.now()}`,
          caseId: id,
          type: "audit",
          title: "Case re-opened",
          timestamp: new Date().toISOString(),
        });
      }

      affected.push({ ...c });
    });

    res.json({ success: true, data: affected, count: affected.length });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed batch action" });
  }
};

export const handleGetCaseStats: RequestHandler = (req, res) => {
  try {
    const byStatus = { new: 0, assigned: 0, in_progress: 0, resolved: 0 } as Record<Case["status"], number>;
    const byPriority = { low: 0, medium: 0, high: 0, critical: 0 } as Record<Case["priority"], number>;
    let resolved = 0;
    let totalHours = 0;

    cases.forEach((c) => {
      byStatus[c.status] += 1;
      byPriority[c.priority] += 1;
      if (c.status === "resolved" && c.resolvedAt) {
        resolved += 1;
        const ms = new Date(c.resolvedAt).getTime() - new Date(c.timestamp).getTime();
        totalHours += Math.max(0, ms) / (1000 * 60 * 60);
      }
    });

    const closeRate = cases.length ? Math.round((resolved / cases.length) * 100) : 0;
    const avgInvestigationHours = resolved ? Math.round((totalHours / resolved) * 10) / 10 : 0;

    res.json({ success: true, data: { byStatus, byPriority, closeRate, avgInvestigationHours } });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to get stats" });
  }
};
