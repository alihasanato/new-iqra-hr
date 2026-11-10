import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { db, User } from "../db/database.js";
import { api } from "@/src/types/api.js";

const JWT_SECRET =
  api.JWT_SECRET || "iqra-hr-secure-portal-jwt-secret-key-production";

export interface AuthenticatedRequest extends Request {
  user?: User;
}

export function generateToken(user: User): string {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
      permissions: user.permissions,
    },
    JWT_SECRET,
    { expiresIn: "8h" },
  );
}

export function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res
      .status(401)
      .json({ error: "Unauthorized: Missing or invalid authorization token" });
    return;
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
    const user = db.getUserById(decoded.id);

    if (!user || !user.isActive) {
      res
        .status(401)
        .json({ error: "Unauthorized: User account not found or deactivated" });
      return;
    }

    req.user = user;
    next();
  } catch (err) {
    res
      .status(401)
      .json({ error: "Unauthorized: Token has expired or is invalid" });
  }
}

export function requirePermission(permission: string) {
  return (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): void => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    if (
      req.user.role === "super_admin" ||
      req.user.permissions.includes(permission)
    ) {
      next();
    } else {
      res.status(403).json({
        error: `Forbidden: Lacks required permission '${permission}'`,
        userRole: req.user.role,
      });
    }
  };
}

export function requireRoles(...roles: string[]) {
  return (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): void => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    if (roles.includes(req.user.role)) {
      next();
    } else {
      res.status(403).json({
        error: `Forbidden: Role '${req.user.role}' is not authorized for this resource`,
      });
    }
  };
}
