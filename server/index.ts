import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer as createHttpServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { handlePing } from "./routes/ping";
import { handleGetCases, handleCreateCase, handleGetCaseById, handleAddEvidence, handleAddNote, handleBatchAction, handleGetCaseStats, setCasesIO } from "./routes/cases";
import { handleGetAlerts, handleDispatchAlert, handleGetBooths } from "./routes/alerts";
import { handleGetOfficers, handleAllocateOfficer, handleUpdateOfficerLocation, setOfficersIO } from "./routes/officers";
import { handlePanicAlert } from "./routes/panic";
import { handleCreateReferral, handleGetReferrals, handleUpdateReferralStatus } from "./routes/referrals";

export function createServer() {
  const app = express();
  const httpServer = createHttpServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health check endpoint
  app.get("/api/ping", handlePing);

  // Case Management Routes
  app.get("/api/cases", handleGetCases);
  app.get("/api/cases/stats", handleGetCaseStats);
  app.get("/api/cases/:id", handleGetCaseById);
  app.post("/api/cases/new", handleCreateCase);
  app.post("/api/cases/:id/evidence", handleAddEvidence);
  app.post("/api/cases/:id/notes", handleAddNote);
  app.post("/api/cases/batch", handleBatchAction);

  // Alert Management Routes
  app.get("/api/alerts", handleGetAlerts);
  app.post("/api/alerts/dispatch", handleDispatchAlert);
  app.get("/api/booths", handleGetBooths);

  // Officer Management Routes
  app.get("/api/officers", handleGetOfficers);
  app.post("/api/officers/allocate", handleAllocateOfficer);
  app.post("/api/officers/:id/location", handleUpdateOfficerLocation);

  // Panic Alert Routes
  app.post("/api/panic", handlePanicAlert);

  // Referral Routes
  app.post("/api/referrals/create", handleCreateReferral);
  app.get("/api/referrals", handleGetReferrals);
  app.post("/api/referrals/:id/status", handleUpdateReferralStatus);

  // Socket.io Event Handlers
  setCasesIO(io);
  setOfficersIO(io);

  io.on("connection", (socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    // Join booth room for targeted alerts
    socket.on("join_booth", (boothId: string) => {
      socket.join(`booth_${boothId}`);
      console.log(`[Socket.io] Client ${socket.id} joined booth_${boothId}`);
    });

    // Listen for case updates
    socket.on("case_update", (data) => {
      console.log(`[Socket.io] Case update from ${socket.id}:`, data);
      io.emit("newCaseAlert", data);
    });

    // Listen for alert acknowledgments
    socket.on("alert_ack", (alertId: string) => {
      console.log(`[Socket.io] Alert acknowledged: ${alertId}`);
      io.emit("ackAlert", { alertId, timestamp: new Date() });
    });

    // Panic alert handler
    socket.on("panic_alert", (data) => {
      console.log(`[Socket.io] Panic alert received:`, data);
      io.emit("panicAlert", data);
    });

    socket.on("disconnect", () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
    });
  });

  return { app, httpServer, io };
}
