// backend\src\controllers\auth.controller.ts
import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { AuthRequest } from '../middlewares/auth.middleware';

export class AuthController {
    private authService = new AuthService();

    // ===================== Register =====================
    async register(req: Request, res: Response, next: NextFunction) {
        try {
            const result = await this.authService.register(req.body);
            res.status(201).json(result); // { user, message }
        } catch (err) {
            next(err);
        }
    }

    // ===================== Verify Email =====================
    async verifyEmail(req: Request, res: Response, next: NextFunction) {
        try {
            const token = req.query.token as string;
            const result = await this.authService.verifyEmail(token);
            if (!result.success) return res.status(400).json(result);
            res.json(result);
        } catch (err) {
            next(err);
        }
    }

    // ===================== Login =====================
    async login(req: Request, res: Response, next: NextFunction) {
        try {
            const { identifier, email, username, password } = req.body;

            // 🔥 ưu tiên identifier, fallback email/username
            const loginId = identifier || email || username;

            if (!loginId || !password) {
                return res.status(400).json({ message: 'Identifier and password are required' });
            }

            const result = await this.authService.login(loginId, password, req.ip);

            if (!result) {
                return res.status(401).json({ message: 'Invalid credentials' });
            }

            res.json(result); // ✅ { user, access_token, refresh_token, expires_in }
        } catch (err) {
            next(err);
        }
    }

    // ===================== Reset Password =====================
    async resetPassword(req: Request, res: Response, next: NextFunction) {
        try {
            const { token, new_password } = req.body;
            if (!token || !new_password) {
                return res.status(400).json({ message: 'Token and new password are required' });
            }

            // Xác thực token
            const verify = await this.authService.verifyResetToken(token);
            if (!verify.valid) {
                return res.status(400).json({ message: 'Invalid or expired token' });
            }

            // Đổi mật khẩu
            await this.authService.changePassword(verify.userId, new_password);

            res.json({ success: true, message: 'Password reset successfully' });
        } catch (err) {
            next(err);
        }
    }

    // ===================== Refresh JWT Login =====================
    async refreshToken(req: Request, res: Response, next: NextFunction) {
        try {
            const { resetToken } = req.body;
            const result = await this.authService.refreshLoginToken(resetToken);
            if (!result.success) return res.status(401).json(result);
            res.json(result); // { success: true, token }
        } catch (err) {
            next(err);
        }
    }

    // ===================== Forgot Password =====================
    async forgotPassword(req: Request, res: Response, next: NextFunction) {
        try {
            const { email } = req.body;
            const result = await this.authService.sendForgotPasswordEmail(email);
            if (!result.success) return res.status(400).json(result);
            res.json(result); // { success: true, message }
        } catch (err) {
            next(err);
        }
    }

    // ===================== Change Password =====================
    async changePassword(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const userId = req.user?.id;
            if (!userId) return res.status(401).json({ message: 'Not authenticated' });

            const { newPassword } = req.body;
            await this.authService.changePassword(userId, newPassword);
            res.json({ success: true, message: 'Password changed successfully' });
        } catch (err) {
            next(err);
        }
    }

    // ===================== Update User Info =====================
    async updateUserInfo(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const userId = req.user?.id;
            if (!userId) return res.status(401).json({ message: 'Not authenticated' });

            // Log dữ liệu request body và userId để kiểm tra
            console.log('Updating user info for userId:', userId);
            console.log('Request body:', req.body);

            const result = await this.authService.updateUserInfo(userId, req.body);
            if (!result) {
                console.log('Update failed for userId:', userId);
                return res.status(500).json({ message: 'Failed to update profile' });
            }

            return res.json({ success: true, result });
        } catch (err) {
            // Log chi tiết lỗi khi có exception
            console.error('Error updating user info:', err);
            next(err); // Gửi lỗi cho middleware xử lý lỗi
        }
    }

    // ===================== Logout =====================
    async logout(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const token = req.headers.authorization?.split(' ')[1];
            if (!token) return res.status(400).json({ success: false, message: 'Token missing' });

            const result = this.authService.logout(token);
            res.json(result); // { success: true }
        } catch (err) {
            next(err);
        }
    }

    // ===================== Get Profile =====================
    async getProfile(req: Request, res: Response, next: NextFunction) {
        try {
            if (!req.user) {
                return res.status(401).json({ message: 'Not authenticated' });
            }

            const userId = req.user.id;
            const user = await this.authService.getProfile(userId);

            res.json({ user });
        } catch (err) {
            next(err);
        }
    }
}