import express from "express";
import morgan from "morgan";
import path from "path";
import "dotenv/config";
import authRoutes from "./server/routes/auth.routes.js";
import employeeRoutes from "./server/routes/employees.routes.js";
import attendanceRoutes from "./server/routes/attendance.routes.js";
import salaryRoutes from "./server/routes/salaries.routes.js";
import auditRoutes from "./server/routes/audit.routes.js";
import importExportRoutes from "./server/routes/import-export.routes.js";
import assetRoutes from "./server/routes/assets.routes.js";
import vacationRoutes from "./server/routes/vacations.routes.js";
import departmentPayrollRoutes from "./server/routes/department-payroll.routes.js";
import organizationRoutes from "./server/routes/organization.routes.js";
import clearanceRoutes from "./server/routes/clearances.routes.js";
import { db } from "./server/db/database.js";
import { api } from "./src/types/api.js";

const app = express();
const PORT = Number(api.PORT) || 3000;
const HOST = api.HOST || "0.0.0.0";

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

app.use(morgan("dev"));

// JSON and URL-encoded body parser
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

// Keep liveness checks independent from the serialized database request lock.
app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    app: "IQRA HR Portal",
    version: "2.4.0",
    encryption: "AES-256-GCM At Rest & TLS In Transit",
    database: "MongoDB",
    mode: api.NODE_ENV || "development",
  });
});

// Mount API routes
app.use("/api", db.middleware());
app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/vacations", vacationRoutes);
app.use("/api/salaries", salaryRoutes);
app.use("/api/department-payroll", departmentPayrollRoutes);
app.use("/api/organization", organizationRoutes);
app.use("/api/clearances", clearanceRoutes);
app.use("/api/audit-logs", auditRoutes);
app.use("/api/import-export", importExportRoutes);

async function startServer() {
  await db.connect();
  const isDev =
    api.NODE_ENV !== "production" && !process.argv.includes("--production");

  if (isDev) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const appPath = api.IQRA_APP_PATH || process.cwd();
    const webPath = api.IQRA_WEB_PATH || path.join(appPath, "dist");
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

if (api.IQRA_ELECTRON !== "true") {
  serverReady.catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}
