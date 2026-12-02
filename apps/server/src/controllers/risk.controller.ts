
import type { Request, Response } from "express";
import { z } from "zod";
import { assessAccessRequest } from "../services/risk.service.js";

const requestIdSchema = z.string().uuid();

export async function assessRiskController(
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
    const assessment = await assessAccessRequest(
      validation.data,
      req.auth.userId
    );

    return res.status(201).json({
      message: "Risk assessment completed",
      assessment,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ACCESS_REQUEST_NOT_FOUND") {
        return res.status(404).json({
          message: "Access request not found",
        });
      }

      if (error.message === "ACCESS_REQUEST_FORBIDDEN") {
        return res.status(403).json({
          message: "You cannot assess another user's request",
        });
      }

      if (error.message === "REQUEST_ALREADY_EVALUATED") {
        return res.status(409).json({
          message: "Access request has already been evaluated",
        });
      }
      if (error.message === "RISK_ALREADY_ASSESSED") {
        return res.status(409).json({
            message: "Risk assessment already exists for this request",
        });
}
    }

    console.error("Risk assessment error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}
