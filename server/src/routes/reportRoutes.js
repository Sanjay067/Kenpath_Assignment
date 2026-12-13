import { Router } from 'express';
import { getReports } from '../controllers/reportController.js';
import { isAuthenticated } from '../middleware/authMiddleware.js';

const router = Router();

router.use(isAuthenticated);

router.get('/', getReports);

export default router;
