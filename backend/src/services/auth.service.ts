// backend\src\services\auth.service.ts
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../repositories/user.repository';
import { User } from '../types';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { BaseService } from './base.service';
dotenv.config();

interface TokenBlacklistEntry {
    token: string;
    expiresAt: number;
}

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8000';

export class AuthService extends BaseService<User> {
    private userRepo = new UserRepository();
    private tokenBlacklist: TokenBlacklistEntry[] = [];

    constructor() {
        super(new UserRepository());
    }

    // ===================== Register / verify email =====================
    async register(data: Partial<User> & { password?: string; confirm_password?: string }) {
        // kiểm tra email + password từ client
        if (!data.password || !data.email) throw new Error('Email & password required');

        // hash password từ client và gán cho password_hash
        data.password_hash = await bcrypt.hash(data.password, Number(process.env.BCRYPT_ROUNDS) || 10);

        // xóa password gốc và confirm_password trước khi lưu vào DB
        delete data.password;
        delete data.confirm_password;

        const userId = await this.create(data);
        const user = await this.findById(userId);
        if (!user) throw new Error('User creation failed');

        // Tạo email verification token
        const emailToken = jwt.sign({ id: user.id }, process.env.JWT_SECRET!, { expiresIn: '1d' });
        const verificationLink = `${frontendUrl}/auth/verify-email?token=${emailToken}`;

        await this.sendEmail(user.email, 'Verify your email', verificationLink);

        return { user, message: 'Registered successfully, please verify your email' };
    }

    async verifyEmail(token: string) {
        try {
            const payload = jwt.verify(token, process.env.JWT_SECRET!) as { id: number };
            const user = await this.update(payload.id, { is_active: true });
            return { success: true, user };
        } catch {
            return { success: false, message: 'Invalid or expired token' };
        }
    }

    // ===================== Login + reset token =====================
    async login(identifier: string, password: string, ip?: string) {
        const user = await this.userRepo.findByEmailOrUsername(identifier);
        if (!user) return null;
        if (!user.is_active) throw new Error('Email not verified');

        const match = await bcrypt.compare(password, user.password_hash);
        if (!match) return null;

        await this.update(user.id, {
            last_login: new Date().toString(),
            last_login_ip: (ip === '::1' ? '127.0.0.1' : ip) || undefined,
            failed_login_attempts: 0
        });

        const accessToken = jwt.sign(
            { id: user.id, email: user.email, role: user.role, employeeId: user.employee_id },
            process.env.JWT_SECRET!,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        const refreshToken = jwt.sign(
            { id: user.id },
            process.env.JWT_REFRESH_SECRET!,
            { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN }
        );

        const { password_hash, ...safeUser } = user;

        return {
            user: safeUser,
            access_token: accessToken,
            refresh_token: refreshToken,
            expires_in: process.env.JWT_EXPIRES_IN
        };
    }

    // ===================== Verify tokens =====================
    async verifyLoginToken(token: string) {
        if (this.isTokenBlacklisted(token)) return { valid: false };
        try {
            const payload = jwt.verify(token, process.env.JWT_SECRET!) as { id: number, email: string, role: string };
            return { valid: true, payload };
        } catch {
            return { valid: false };
        }
    }

    async verifyResetToken(resetToken: string): Promise<{ valid: true; userId: number } | { valid: false }> {
        try {
            const payload = jwt.verify(resetToken, process.env.JWT_SECRET!) as { id: number };
            return { valid: true, userId: payload.id };
        } catch {
            return { valid: false };
        }
    }

    // ===================== Refresh JWT login =====================
    async refreshLoginToken(resetToken: string) {
        const verify = await this.verifyResetToken(resetToken);

        // Guard: nếu không valid, trả về ngay
        if (!verify.valid) return { success: false, message: 'Reset token expired' };

        // Ở đây TS đã hiểu verify.userId chắc chắn là number
        const user = await this.findById(verify.userId);
        if (!user) return { success: false, message: 'User not found' };

        const newToken = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET!,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );
        return { success: true, token: newToken };
    }

    // ===================== Logout / Revoke token =====================
    logout(token: string) {
        try {
            const payload = jwt.verify(token, process.env.JWT_SECRET!) as { exp: number };
            this.tokenBlacklist.push({ token, expiresAt: payload.exp * 1000 });
            return { success: true };
        } catch {
            return { success: false };
        }
    }

    private isTokenBlacklisted(token: string) {
        // Xóa token hết hạn trước
        const now = Date.now();
        this.tokenBlacklist = this.tokenBlacklist.filter(t => t.expiresAt > now);

        return this.tokenBlacklist.some(t => t.token === token);
    }

    // ===================== Change password =====================
    async changePassword(userId: number, newPassword: string) {
        const hashed = await bcrypt.hash(newPassword, Number(process.env.BCRYPT_ROUNDS) || 10);
        return this.update(userId, { password_hash: hashed });
    }

    // ===================== Update user info =====================
    async updateUserInfo(userId: number, data: Partial<User>) {
        return this.update(userId, data);
    }

    // ===================== Forgot password =====================
    async sendForgotPasswordEmail(email: string) {
        const user = await this.userRepo.findByEmail(email);
        if (!user) return { success: false, message: 'Email not found' };

        const resetToken = jwt.sign({ id: user.id }, process.env.JWT_SECRET!, { expiresIn: '30m' });
        const resetLink = `${frontendUrl}/auth/reset-password?token=${resetToken}`;

        await this.sendEmail(email, 'Reset your password', resetLink);
        return { success: true, message: 'Reset email sent' };
    }

    // ===================== Email helper =====================
    private async sendEmail(to: string, subject: string, link: string) {
        try {
            const transporter = nodemailer.createTransport({
                host: process.env.SMTP_HOST,
                port: Number(process.env.SMTP_PORT),
                secure: process.env.SMTP_SECURE === 'true', // true nếu port 465
                auth: {
                    user: process.env.SMTP_USER,
                    pass: process.env.SMTP_PASS
                }
            });

            await transporter.sendMail({
                from: `"Support" <${process.env.SMTP_USER}>`,
                to,
                subject,
                text: `Link: ${link}`,
                html: `<p>Click here: <a href="${link}">${link}</a></p>`
            });

            console.log(`[EMAIL SENT] to: ${to}`);
        } catch (err) {
            console.error('[EMAIL ERROR]', err);
            throw new Error('Failed to send email');
        }
    }

    async getProfile(userId: number) {
        // Lấy thông tin người dùng từ repository
        const user = await this.findById(userId);

        // Nếu không tìm thấy người dùng, trả về lỗi
        if (!user) {
            throw new Error('User not found');
        }

        // Trả về thông tin người dùng mà không có mật khẩu
        const { password_hash, ...userWithoutPassword } = user;
        return userWithoutPassword;
    }
}