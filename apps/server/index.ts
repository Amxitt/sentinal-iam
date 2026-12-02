import "dotenv/config";
import express from "express";
import authRouter from "./src/routes/auth.route.js";
import { authenticateSession } from "./src/middleware/auth.middleware.js";
import { requirePermission } from "./src/middleware/authorize.middleware.js";
import roleRouter from "./src/routes/role.routes.js";
import accessRequestRouter from "./src/routes/access-request.route.js";
import auditRouter from "./src/routes/audit.route.js";

const app = express();
const allowedOrigins = [
  "http://localhost:3000",
  "https://sentinal-iam.vercel.app",
];

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
  }

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());
app.use("/api/access-requests", accessRequestRouter);
app.use("/api/audit-logs", auditRouter);

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "healthy",
    service: "ZTA-IAM API",
  });
});

app.use("/api/auth", authRouter);

app.get("/api/auth/session", authenticateSession, (req, res) => {
  return res.status(200).json({
    message: "Session authenticated successfully",
    auth: req.auth,
  });
});

app.get(
  "/api/test/audit-logs",
  authenticateSession,
  requirePermission("audit-logs", "READ"),
  (_req, res) => {
    return res.status(200).json({
      message: "You have permission to read audit logs",
    });
  }
);

app.use("/api/roles", roleRouter);

const PORT = process.env.PORT || 3001;

console.log(
  "DATABASE_URL loaded:",
  Boolean(process.env.DATABASE_URL)
);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});