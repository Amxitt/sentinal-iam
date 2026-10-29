import type { Request, Response, NextFunction } from "express";
import { prisma } from "@repo/db";
import { hashSessionToken } from "../utils/token.js";

export async function authenticateSession(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication token required",
      });
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        message: "Invalid authentication token",
      });
    }

    const tokenHash = hashSessionToken(token);

    const session = await prisma.session.findUnique({
      where: {
        tokenHash,
      },
      include: {
        user: true,
      },
    });

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      return res.status(401).json({
        message: "Session is invalid or expired",
      });
    }

    if (session.user.status !== "ACTIVE") {
      return res.status(403).json({
        message: "Account is not active",
      });
    }

    req.auth = {
      userId: session.userId,
      sessionId: session.id,
    };

    next();
  } catch (error) {
    console.error("Session authentication error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}