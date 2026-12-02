import { Router } from "express";
import { getAuditEventsController } from "../controllers/audit.controller.js";
import { authenticateSession } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/authorize.middleware.js";

const auditRouter = Router();

auditRouter.use(authenticateSession);
auditRouter.get(
  "/",
  requirePermission("audit-logs", "READ"),
  getAuditEventsController
);

export default auditRouter;