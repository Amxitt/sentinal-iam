import { assessRiskController } from "../controllers/risk.controller.js";
import { Router } from "express";
import {
  createAccessRequestController,
  getMyAccessRequestsController,
} from "../controllers/access-request.controller.js";
import { authenticateSession } from "../middleware/auth.middleware.js";
import { evaluatePolicyController } from "../controllers/policy.controller.js";
import {
  createMFAChallengeController,
  verifyMFAChallengeController,
} from "../controllers/mfa.controller.js";

const accessRequestRouter = Router();

accessRequestRouter.use(authenticateSession);

accessRequestRouter.post("/", createAccessRequestController);
accessRequestRouter.get("/me", getMyAccessRequestsController);
accessRequestRouter.post("/:requestId/assess", assessRiskController);
accessRequestRouter.post("/:requestId/evaluate", evaluatePolicyController);
accessRequestRouter.post("/mfa/challenge", createMFAChallengeController);
accessRequestRouter.post("/mfa/verify", verifyMFAChallengeController);

export default accessRequestRouter;
