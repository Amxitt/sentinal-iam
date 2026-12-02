
import { Router } from "express";
import {
  createAccessRequestController,
  getMyAccessRequestsController,
} from "../controllers/access-request.controller.js";
import { authenticateSession } from "../middleware/auth.middleware.js";

const accessRequestRouter = Router();

accessRequestRouter.use(authenticateSession);

accessRequestRouter.post("/", createAccessRequestController);
accessRequestRouter.get("/me", getMyAccessRequestsController);

export default accessRequestRouter;
