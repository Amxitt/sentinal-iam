
import type { Request, Response } from "express";
import { z } from "zod";
import { evaluateAccessRequest } from "../services/policy.service.js";

const requestIdSchema = z.string().uuid();

export async function evaluatePolicyController(
  req: Request,
  res: Response
) {
  const validation = requestIdSchema.safeParse(req.params.requestId);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid access request ID",
    });
  }

  if (!req.auth) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const decision = await evaluateAccessRequest(
      validation.data,
      req.auth.userId
    );

    return res.status(201).json({
      message: "Policy evaluation completed",
      decision,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ACCESS_REQUEST_NOT_FOUND") {
        return res.status(404).json({ message: "Access request not found" });
      }

      if (error.message === "ACCESS_REQUEST_FORBIDDEN") {
        return res.status(403).json({ message: "You cannot evaluate another user's request" });
      }

      if (error.message === "REQUEST_ALREADY_EVALUATED") {
        return res.status(409).json({ message: "Access request has already been evaluated" });
      }

      if (error.message === "RISK_ASSESSMENT_REQUIRED") {
        return res.status(400).json({ message: "Risk assessment must be completed first" });
      }

      if (error.message === "NO_ACTIVE_POLICY") {
        return res.status(503).json({ message: "No active policy is configured" });
      }
    }

    console.error("Policy evaluation error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}
