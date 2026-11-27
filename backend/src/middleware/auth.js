import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.forgefolio_token;
    if (!token) return res.status(401).json({ message: 'Sign in required.' });
    const { userId } = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(userId).select('_id name email role studentId courses');
    if (!req.user) return res.status(401).json({ message: 'User no longer exists.' });
    next();
  } catch { res.status(401).json({ message: 'Session expired. Sign in again.' }); }
}

export const requireRole = role => (req, res, next) => req.user?.role === role
  ? next() : res.status(403).json({ message: `${role} access required.` });

export function canAccessProject(user, project) {
  if (user.role === 'student') return String(project.student) === String(user.id || user._id);
  return Array.isArray(user.courses) && user.courses.includes(project.course);
}

export function projectScope(user) {
  if (user.role === 'student') return { student: user.id || user._id };
  return { course: { $in: Array.isArray(user.courses) ? user.courses : [] } };
}

export function requireSameOrigin(req, res, next) {
  const origin = req.get('origin');
  const configuredOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';
  if (!origin || origin !== new URL(configuredOrigin).origin) return res.status(403).json({ message: 'Request origin is not allowed.' });
  next();
}
