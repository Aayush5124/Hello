/**
 * Shared types between client and server
 */

export interface Case {
  id: string;
  type: string;
  location: string;
  region: string;
  priority: "critical" | "high" | "medium" | "low";
  status: "new" | "assigned" | "in_progress" | "resolved";
  timestamp: string;
  resolvedAt?: string | null;
  description: string;
  assignedTo?: string | null;
}

export interface EvidenceItem {
  id: string;
  caseId: string;
  kind: "photo" | "video" | "document";
  name: string;
  url?: string;
  dataUrl?: string;
  uploadedAt: string;
  authenticityScore: number;
  authenticityFlags: string[];
  chainOfCustody: { holder: string; timestamp: string; action: string }[];
}

export interface NoteItem {
  id: string;
  caseId: string;
  author: string;
  text: string;
  createdAt: string;
  kind: "officer_note" | "witness_statement";
  attachments?: { name: string; url?: string; dataUrl?: string }[];
}

export interface TimelineEvent {
  id: string;
  caseId: string;
  type:
    | "created"
    | "status_change"
    | "priority_change"
    | "assignment"
    | "evidence_added"
    | "note_added"
    | "audit";
  title: string;
  description?: string;
  timestamp: string;
  meta?: Record<string, any>;
}

export interface CaseDetail extends Case {
  evidence: EvidenceItem[];
  notes: NoteItem[];
  timeline: TimelineEvent[];
  audit: TimelineEvent[];
}

export interface CaseResponse {
  success: boolean;
  data?: Case | Case[] | CaseDetail;
  message?: string;
  error?: string;
  count?: number;
}

export interface CaseStatsResponse {
  success: boolean;
  data: {
    byStatus: Record<Case["status"], number>;
    byPriority: Record<Case["priority"], number>;
    closeRate: number;
    avgInvestigationHours: number;
  };
}

export interface Officer {
  id: string;
  name: string;
  badge: string;
  status: "on_duty" | "off_duty" | "on_assignment";
  location: { lat: number; lng: number };
  currentCase?: string;
}

export interface OfficerResponse {
  success: boolean;
  data?: Officer | Officer[];
  message?: string;
  error?: string;
  count?: number;
}

export interface Alert {
  id: string;
  caseId: string;
  message: string;
  booths: string[];
  timestamp: string;
  acknowledged: boolean;
}

export interface AlertResponse {
  success: boolean;
  data?: Alert | Alert[];
  message?: string;
  error?: string;
  count?: number;
}

export interface PanicAlert {
  id: string;
  boothId: string;
  location: { lat: number; lng: number };
  timestamp: string;
  status: "active" | "resolved";
}

export interface PingResponse {
  message: string;
  timestamp: string;
}
