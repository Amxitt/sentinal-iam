import { Router } from "express";
import {
  registerController,
  loginController,
  logoutController
} from "../controllers/auth.controller.js";
import { authenticateSession } from "../middleware/auth.middleware.js";

const authRouter = Router();

authRouter.post("/register", registerController);
authRouter.post("/login", loginController);
authRouter.post("/logout", authenticateSession, logoutController);


export default authRouter;