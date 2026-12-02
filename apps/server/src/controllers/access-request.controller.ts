
import type { Request, Response } from "express";
import { evaluatePolicyController } from "../controllers/policy.controller.js";
import { z } from "zod";
import {
  createAccessRequest,
  getUserAccessRequests,
} from "../services/access-request.service.js";

const createAccessRequestSchema = z.object({
  resourceId: z.string().uuid(),
  requestedAction: z.string().trim().min(1).max(50)
    .regex(/^[A-Z_]+$/),
  reason: z.string().trim().min(5).max(500).optional(),
});

export async function createAccessRequestController(
  req: Request,
  res: Response
) {
  const validation = createAccessRequestSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid access request data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  if (!req.auth) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const request = await createAccessRequest({
      ...validation.data,
      userId: req.auth.userId,
      sessionId: req.auth.sessionId,
    });

    return res.status(201).json({
      message: "Access request created successfully",
      request,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "RESOURCE_NOT_FOUND") {
        return res.status(404).json({ message: "Resource not found" });
      }

      if (error.message === "INVALID_SESSION") {
        return res.status(401).json({ message: "Invalid session" });
      }
    }

    console.error("Access request creation error:", error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

export async function getMyAccessRequestsController(
  req: Request,
  res: Response
) {
  if (!req.auth) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const requests = await getUserAccessRequests(req.auth.userId);

    return res.status(200).json({ requests });
  } catch (error) {
    console.error("Access request retrieval error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}
