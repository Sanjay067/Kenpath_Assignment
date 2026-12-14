import { Router } from 'express';
import {
  getPatientReports,
  listPatients,
} from '../controllers/doctorController.js';
import { isAuthenticated, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(isAuthenticated, requireRole('doctor'));

router.get('/patients', listPatients);
router.get('/patients/:patientId/reports', getPatientReports);

export default router;
