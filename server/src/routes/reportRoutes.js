import { Router } from 'express';
import { getReports } from '../controllers/reportController.js';
import { isAuthenticated } from '../middleware/authMiddleware.js';

const router = Router();



router.get('/', isAuthenticated, getReports);

export default router;
