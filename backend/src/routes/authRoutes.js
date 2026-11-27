import { Router } from 'express';
import { currentUser, demoLogin, logout } from '../controllers/authController.js';
import { requireAuth, requireSameOrigin } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
const router = Router();
router.post('/demo', requireSameOrigin, asyncHandler(demoLogin));
router.post('/logout', requireSameOrigin, logout);
router.get('/me', requireAuth, currentUser);
export default router;
