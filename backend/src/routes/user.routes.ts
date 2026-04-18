import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import middlewares from '../middlewares';

const router = Router();
const controller = new UserController();

router.use(middlewares.auth.authenticate);

// =========================
// PAGINATION / QUERY
// =========================
router.get('/paginated', controller.paginate.bind(controller));

// =========================
// BUSINESS APIs (SPECIFIC ROUTES FIRST)
// =========================

// Get user by email
router.get('/email/:email', controller.getByEmail.bind(controller));

// Get users by role
router.get('/role/:role', controller.getByRole.bind(controller));

// Active users
router.get('/active/list', controller.getActiveUsers.bind(controller));

// Locked users
router.get('/locked/list', controller.getLockedUsers.bind(controller));

// =========================
// STATUS MANAGEMENT
// =========================

// Activate user
router.patch('/:id/activate', controller.activate.bind(controller));

// Deactivate user
router.patch('/:id/deactivate', controller.deactivate.bind(controller));

// Lock user
router.patch('/:id/lock', controller.lock.bind(controller));

// Unlock user
router.patch('/:id/unlock', controller.unlock.bind(controller));

// =========================
// CRUD (GENERAL ROUTES LAST)
// =========================
router.get('/', controller.getAll.bind(controller));
router.get('/:id', controller.getById.bind(controller));
router.post('/', controller.create.bind(controller));
router.put('/:id', controller.update.bind(controller));
router.delete('/:id', controller.delete.bind(controller));

export default router;