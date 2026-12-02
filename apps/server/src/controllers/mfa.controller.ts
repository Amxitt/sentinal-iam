
import type { Request, Response } from "express";
import { z } from "zod";
import {
  createMFAChallenge,
  verifyMFAChallenge,
} from "../services/mfa.service.js";

const createChallengeSchema = z.object({
  requestId: z.string().uuid(),
});

const verifyChallengeSchema = z.object({
  challengeId: z.string().uuid(),
  otp: z.string().regex(/^\d{6}$/, "OTP must contain exactly 6 digits"),
});

export async function createMFAChallengeController(
  req: Request,
  res: Response
) {
  const validation = createChallengeSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid request data",
      errors: validation.error.flatten(),
    });
  }

  if (!req.auth) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const challenge = await createMFAChallenge(
      validation.data.requestId,
      req.auth.userId
    );

    return res.status(201).json({
      message: "MFA challenge created",
      challenge,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ACCESS_REQUEST_NOT_FOUND") {
        return res.status(404).json({ message: "Access request not found" });
      }

      if (error.message === "ACCESS_REQUEST_FORBIDDEN") {
        return res.status(403).json({ message: "You cannot access this request" });
      }

      if (error.message === "REQUEST_NOT_EVALUATED") {
        return res.status(409).json({ message: "Policy evaluation is required first" });
      }

      if (error.message === "MFA_NOT_REQUIRED") {
        return res.status(400).json({ message: "MFA is not required for this request" });
      }

      if (error.message === "ACTIVE_CHALLENGE_EXISTS") {
        return res.status(409).json({ message: "An active MFA challenge already exists" });
      }
    }

    console.error("MFA challenge error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function verifyMFAChallengeController(
  req: Request,
  res: Response
) {
  const validation = verifyChallengeSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid request data",
      errors: validation.error.flatten(),
    });
  }

  if (!req.auth) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const result = await verifyMFAChallenge(
      validation.data.challengeId,
      req.auth.userId,
      validation.data.otp
    );

    return res.status(200).json({
      message: "MFA verification successful",
      result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "CHALLENGE_NOT_FOUND") {
        return res.status(404).json({ message: "MFA challenge not found" });
      }

      if (error.message === "CHALLENGE_ALREADY_USED") {
        return res.status(409).json({ message: "MFA challenge has already been used" });
      }

      if (error.message === "CHALLENGE_EXPIRED") {
        return res.status(410).json({ message: "MFA challenge has expired" });
      }

      if (error.message === "MAX_ATTEMPTS_EXCEEDED") {
        return res.status(429).json({ message: "Maximum OTP attempts exceeded" });
      }

      if (error.message === "INVALID_OTP") {
        return res.status(400).json({ message: "Invalid OTP" });
      }
    }

    console.error("MFA verification error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
