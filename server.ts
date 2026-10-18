import express from "express";
import path from "path";
import dotenv from "dotenv";
import authRoutes from "./server/routes/auth.routes.js";
import employeeRoutes from "./server/routes/employees.routes.js";
import attendanceRoutes from "./server/routes/attendance.routes.js";
import salaryRoutes from "./server/routes/salaries.routes.js";
import auditRoutes from "./server/routes/audit.routes.js";
import syncRoutes from "./server/routes/sync.routes.js";
import importExportRoutes from "./server/routes/import-export.routes.js";
import assetRoutes from "./server/routes/assets.routes.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";

// Security and transit encryption headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains",
  );
  next();
});

// JSON and URL-encoded body parser
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

// Mount API routes
app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/salaries", salaryRoutes);
app.use("/api/audit-logs", auditRoutes);
app.use("/api/sync", syncRoutes);
app.use("/api/import-export", importExportRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    app: "IQRA HR Portal",
    version: "2.4.0",
    encryption: "AES-256-GCM At Rest & TLS In Transit",
    mode: process.env.NODE_ENV || "development",
  });
});

async function startServer() {
  const isDev = process.env.NODE_ENV !== "production";

  if (isDev) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const appPath = process.env.IQRA_APP_PATH || process.cwd();
    const webPath = process.env.IQRA_WEB_PATH || path.join(appPath, "dist");
    const distPath = path.resolve(webPath);
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  await new Promise<void>((resolve, reject) => {
    const server = app.listen(PORT, HOST);
    server.once("listening", () => resolve());
    server.once("error", reject);
  });
}

export const serverReady = startServer();

if (process.env.IQRA_ELECTRON !== "true") {
  serverReady.catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}
