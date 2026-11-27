import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDatabase } from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';

const app = express();
const port = Number(process.env.PORT || 3000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters.');
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.get('/api/health', (_req, res) => res.json({ ok: true, database: 'mongodb' }));
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use((error, _req, res, _next) => {
  console.error(error);
  const status = Number(error.status) || (error.name === 'MulterError' ? 400 : 500);
  res.status(status).json({ message: status < 500 ? error.message : 'Unexpected server error.' });
});

await connectDatabase();
app.listen(port, () => console.log(`ForgeFolio API listening on http://localhost:${port}`));
