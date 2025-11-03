import { RequestHandler } from "express";

export const handlePing: RequestHandler = (req, res) => {
  const ping = process.env.PING_MESSAGE ?? "pong";
  res.json({ message: ping, timestamp: new Date() });
};
