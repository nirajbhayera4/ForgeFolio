import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import os from 'node:os';
import { requireAuth, requireRole, requireSameOrigin } from '../middleware/auth.js';
import {
  createProject, gradeProject, listProjectFiles, listProjectVersions, resubmitProjectVersion, setProjectDeadline, markProjectInReview,
  listReviewComments, createReviewComment, replyToReviewComment, resolveReviewComment,
  listRubricTemplates, createRubricTemplate, listProjects, projectSource, projectAssistant, generateProjectReport
} from '../controllers/projectController.js';
const router = Router();
const upload = multer({ dest: path.join(os.tmpdir(), 'forgefolio'), limits: { fileSize: 100 * 1024 * 1024, files: 1 } });
router.use(requireAuth);
router.get('/', listProjects);
router.get('/rubric-templates', requireRole('teacher'), listRubricTemplates);
router.post('/rubric-templates', requireSameOrigin, requireRole('teacher'), createRubricTemplate);
router.post('/', requireSameOrigin, requireRole('student'), upload.single('archive'), createProject);
router.get('/:projectId/files', listProjectFiles);
router.get('/:projectId/source', projectSource);
router.get('/:projectId/versions', listProjectVersions);
router.post('/:projectId/versions', requireSameOrigin, requireRole('student'), upload.single('archive'), resubmitProjectVersion);
router.patch('/:projectId/deadline', requireSameOrigin, requireRole('teacher'), setProjectDeadline);
router.post('/:projectId/review', requireSameOrigin, requireRole('teacher'), markProjectInReview);
router.get('/:projectId/comments', listReviewComments);
router.post('/:projectId/comments', requireSameOrigin, requireRole('teacher'), createReviewComment);
router.post('/:projectId/comments/:commentId/replies', requireSameOrigin, replyToReviewComment);
router.patch('/:projectId/comments/:commentId', requireSameOrigin, resolveReviewComment);
router.post('/:projectId/grade', requireSameOrigin, requireRole('teacher'), gradeProject);
router.post('/:projectId/report', requireSameOrigin, requireRole('teacher'), generateProjectReport);
router.post('/:projectId/assistant', requireSameOrigin, requireRole('teacher'), projectAssistant);
export default router;
