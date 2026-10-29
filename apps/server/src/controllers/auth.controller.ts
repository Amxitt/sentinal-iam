import type { Request, Response } from "express";
import { z } from "zod";
import { loginUser, registerUser, logoutUser } from "../services/auth.service.js";

const registerSchema = z.object({
  displayName: z.string().trim().min(2).max(100),
  username: z.string().trim().min(3).max(30)
    .regex(/^[a-zA-Z0-9_]+$/),
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
});

export async function registerController(req: Request, res: Response) {
  const validation = registerSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid registration data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const user = await registerUser(validation.data);

    return res.status(201).json({
      message: "User registered successfully",
      user,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "EMAIL_ALREADY_EXISTS") {
        return res.status(409).json({
          message: "Email already registered",
        });
      }

      if (error.message === "USERNAME_ALREADY_EXISTS") {
        return res.status(409).json({
          message: "Username already taken",
        });
      }
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

export async function loginController(req: Request, res: Response) {
  const loginSchema = z.object({
    email: z.string().trim().email(),
    password: z.string().min(1).max(72),
  });

  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid login data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const result = await loginUser({
      ...validation.data,
      ipAddress: req.ip,
      userAgent: req.get("user-agent"),
    });

    return res.status(200).json({
      message: "Login successful",
      ...result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "INVALID_CREDENTIALS") {
        return res.status(401).json({
          message: "Invalid email or password",
        });
      }

      if (error.message === "ACCOUNT_NOT_ACTIVE") {
        return res.status(403).json({
          message: "Account is not active",
        });
      }
    }

    console.error("Login error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

export async function logoutController(req: Request, res: Response) {
  try {
    if (!req.auth) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    await logoutUser(req.auth.sessionId);

    return res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}