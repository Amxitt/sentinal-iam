
import type { Request, Response, NextFunction } from "express";
import { getUserPermissions } from "../services/rbac.service.js";

export function requirePermission(resource: string, action: string) {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      if (!req.auth) {
        return res.status(401).json({
          message: "Authentication required",
        });
      }

      const permissions = await getUserPermissions(req.auth.userId);

      const requiredPermission = `${resource}:${action}`;

      if (!permissions.includes(requiredPermission)) {
        return res.status(403).json({
          message: "Insufficient permissions",
          required: requiredPermission,
        });
      }

      next();
    } catch (error) {
      console.error("Authorization error:", error);

      return res.status(500).json({
        message: "Internal server error",
      });
    }
  };
}
