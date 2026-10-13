import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/database.js';
import { generateToken, authenticate, requirePermission, AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

// Login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required' });
    return;
  }

  const user = db.getUserByUsername(username);
  if (!user || !user.isActive) {
    res.status(401).json({ error: 'Invalid credentials or inactive user account' });
    return;
  }

  const isMatch = bcrypt.compareSync(password, user.passwordHash);
  if (!isMatch) {
    db.logAudit({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user.id,
      details: `Failed login attempt for user '${username}'`,
      ipAddress: req.ip || '127.0.0.1',
    });
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  // Update last login
  user.lastLogin = new Date().toISOString();
  db.save();

  const token = generateToken(user);

  db.logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: 'LOGIN',
    entityType: 'User',
    entityId: user.id,
    details: `Successful authenticated session started for user '${user.username}' (${user.role})`,
    ipAddress: req.ip || '127.0.0.1',
  });

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      permissions: user.permissions,
      lastLogin: user.lastLogin,
    },
  });
});

// Current user profile
router.get('/me', authenticate, (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  res.json({
    user: {
      id: req.user.id,
      username: req.user.username,
      email: req.user.email,
      fullName: req.user.fullName,
      role: req.user.role,
      permissions: req.user.permissions,
      lastLogin: req.user.lastLogin,
    },
  });
});

// List users (admin only)
router.get('/users', authenticate, requirePermission('users:manage'), (req, res) => {
  const users = db.getUsers().map(u => ({
    id: u.id,
    username: u.username,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    permissions: u.permissions,
    isActive: u.isActive,
    lastLogin: u.lastLogin,
    createdAt: u.createdAt,
  }));
  res.json({ users });
});

export default router;
