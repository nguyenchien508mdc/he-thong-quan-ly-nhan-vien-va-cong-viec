import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError';

export interface AuthRequest extends Request {
    user?: {
        id: number;
        username: string;
        password_hash?: string;
        email: string;
        role: string;
        employee_id?: number;
        is_active: boolean;
    };
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction): void => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');

        if (!token) {
            throw new AppError(401, 'Authentication required');
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
        console.log("JWT: ", decoded);

        req.user = decoded;
        next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            next(new AppError(401, 'Invalid or expired token'));
        } else {
            next(error);
        }
    }
};

export const authorize = (roles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction): void => {
        if (!req.user) {
            throw new AppError(401, 'Authentication required');
        }

        if (!roles.includes(req.user.role)) {
            throw new AppError(403, 'Insufficient permissions');
        }

        next();
    };
};

export const requirePermission = (permissions: string | string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction): void => {
        if (!req.user) {
            throw new AppError(401, 'Authentication required');
        }

        // Role -> permission mapping
        const rolePermissions: Record<string, string[]> = {
            super_admin: ['*'],
            admin: ['*'],
            hr_manager: ['manage_employees', 'view_employees', 'manage_leaves'],
            project_manager: ['manage_projects', 'manage_tasks', 'view_employees'],
            team_lead: ['manage_tasks', 'view_employees', 'view_reports'],
            employee: ['view_own_tasks', 'update_own_tasks'],
            viewer: ['view_reports']
        };

        const userPermissions = rolePermissions[req.user.role] || [];

        // Normalize permissions input
        const requiredPermissions = Array.isArray(permissions) ? permissions : [permissions];

        // Check: user has at least one required permission
        const hasPermission = requiredPermissions.some(p => userPermissions.includes('*') || userPermissions.includes(p));

        if (!hasPermission) {
            throw new AppError(403, 'Insufficient permissions');
        }

        next();
    };
};

export interface AuthMiddleware {
    authenticate: (req: AuthRequest, res: Response, next: NextFunction) => void;
    authorize: (roles: string[]) => (req: AuthRequest, res: Response, next: NextFunction) => void;
    requirePermission: (permission: string | string[]) => (req: AuthRequest, res: Response, next: NextFunction) => void;
}

const auth: AuthMiddleware = {
    authenticate,
    authorize,
    requirePermission
};

export default auth;