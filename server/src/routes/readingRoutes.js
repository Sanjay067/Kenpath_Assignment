import { Router } from 'express';
import { list, create, update, remove } from '../controllers/readingController.js';
import { isAuthenticated } from '../middleware/authMiddleware.js';

const router = Router();

router.use(isAuthenticated);

router.get('/', list);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

export default router;
