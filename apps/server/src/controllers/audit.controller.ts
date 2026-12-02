import type { Request, Response } from "express";
import { z } from "zod";
import { getAuditEvents } from "../services/audit.service.js";

const getAuditEventsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export async function getAuditEventsController(
  req: Request,
  res: Response
) {
  const validation = getAuditEventsSchema.safeParse(req.query);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid query parameters",
      errors: validation.error.flatten(),
    });
  }

  try {
    const events = await getAuditEvents(validation.data.limit);

    return res.status(200).json({
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Failed to fetch audit events:", error);

    return res.status(500).json({
      message: "Failed to fetch audit events",
    });
  }
}