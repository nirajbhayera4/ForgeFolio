import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Development-only role switch. Replace this route with university-approved OIDC/SAML SSO.
export async function demoLogin(req, res) {
  if (process.env.NODE_ENV === 'production' || process.env.DEMO_AUTH_ENABLED !== 'true') return res.status(404).end();
  const role = req.body.role;
  if (!['student', 'teacher'].includes(role)) return res.status(400).json({ message: 'Choose a valid demo role.' });
  const profile = role === 'student'
    ? { name: 'Aarav Sharma', email: 'aarav.sharma@gehu.ac.in', studentId: 'GEHU/2022/0418', courses: ['Web Development II'] }
    : { name: 'Dr. Meera Joshi', email: 'meera.joshi@gehu.ac.in', courses: ['Web Development II'] };
  const user = await User.findOneAndUpdate({ email: profile.email }, { ...profile, role }, { upsert: true, new: true, setDefaultsOnInsert: true });
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.cookie('forgefolio_token', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 8 * 60 * 60 * 1000 });
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role, studentId: user.studentId, courses: user.courses });
}

export function logout(_req, res) {
  res.clearCookie('forgefolio_token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' }).json({ ok: true });
}
export function currentUser(req, res) { res.json(req.user); }
