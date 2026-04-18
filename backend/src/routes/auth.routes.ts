// backend/src/routes/auth.routes.ts
import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';
import middlewares from '../middlewares';

const router = Router();
const controller = new AuthController();

// ===================== Register =====================
router.post(
    '/register',
    middlewares.validation.validateBody([
        middlewares.validation.validateRequiredString('username'),
        middlewares.validation.validateEmail('email'),
        middlewares.validation.validatePassword('password'),
        middlewares.validation.validatePasswordConfirmation('password', 'confirm_password')
    ]),
    controller.register.bind(controller)
);

// ===================== Verify Email =====================
router.get(
    '/verify-email',
    controller.verifyEmail.bind(controller)
);

// ===================== Login =====================
router.post(
    '/login',
    middlewares.validation.validateBody([
        middlewares.validation.validateRequiredString('identifier'),
        middlewares.validation.validateRequiredString('password')
    ]),
    controller.login.bind(controller)
);

// ===================== Refresh Token =====================
router.post(
    '/refresh-token',
    middlewares.validation.validateBody([
        middlewares.validation.validateRequiredString('resetToken')
    ]),
    controller.refreshToken.bind(controller)
);

// ===================== Forgot Password =====================
router.post(
    '/forgot-password',
    middlewares.validation.validateBody([
        middlewares.validation.validateEmail('email')
    ]),
    controller.forgotPassword.bind(controller)
);

// ===================== Change Password =====================
router.post(
    '/change-password',
    authenticate,
    middlewares.validation.validateBody([
        middlewares.validation.validatePassword('newPassword')
    ]),
    controller.changePassword.bind(controller)
);

// ===================== Reset Password =====================
router.post(
    '/reset-password',
    middlewares.validation.validateBody([
        middlewares.validation.validateRequiredString('token'),
        middlewares.validation.validatePassword('new_password')
    ]),
    controller.resetPassword.bind(controller)
);

// ===================== Update User Info =====================
router.patch(
    '/update-info',
    authenticate,
    controller.updateUserInfo.bind(controller)
);

// ===================== Logout =====================
router.post(
    '/logout',
    authenticate,
    controller.logout.bind(controller)
);

// ===================== Get Profile =====================
router.get(
    '/me',
    authenticate,
    controller.getProfile.bind(controller)
);

export default router;