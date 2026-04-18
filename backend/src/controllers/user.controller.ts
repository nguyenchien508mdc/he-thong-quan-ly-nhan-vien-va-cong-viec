import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { UserService } from '../services/user.service';
import { User, UserRole } from '../types';

export class UserController extends BaseController<User> {
    private userService: UserService;

    constructor() {
        const service = new UserService();
        super(service);
        this.userService = service;
    }

    // =========================
    // OVERRIDE CRUD (optional format response)
    // =========================

    async create(req: Request, res: Response, next: NextFunction) {
        try {
            const id = await this.userService.createUser(req.body);

            const user = await this.userService.findById(id);

            res.status(201).json(user);
        } catch (err) {
            next(err);
        }
    }

    async update(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);

            const success = await this.userService.updateUser(id, req.body);

            if (!success) {
                return res.status(404).json({ message: 'User not found' });
            }

            const updated = await this.userService.findById(id);

            res.json(updated);
        } catch (err) {
            next(err);
        }
    }

    async delete(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);

            const success = await this.userService.delete(id);

            if (!success) {
                return res.status(404).json({ message: 'User not found' });
            }

            res.json({ success: true });
        } catch (err) {
            next(err);
        }
    }

    // =========================
    // USER BUSINESS APIs
    // =========================

    async getByEmail(req: Request, res: Response, next: NextFunction) {
        try {
            const { email } = req.params;

            if (Array.isArray(email)) {
                return res.status(400).json({ message: 'Invalid email' });
            }
            const user = await this.userService.findByEmail(email);

            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }

            res.json(user);
        } catch (err) {
            next(err);
        }
    }

    async getByRole(req: Request, res: Response, next: NextFunction) {
        try {
            const { role } = req.params;

            const users = await this.userService.getUsersByRole(
                role as UserRole
            );

            res.json(users);
        } catch (err) {
            next(err);
        }
    }

    async activate(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);

            await this.userService.activate(id);

            res.json({ success: true });
        } catch (err) {
            next(err);
        }
    }

    async deactivate(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);

            await this.userService.deactivate(id);

            res.json({ success: true });
        } catch (err) {
            next(err);
        }
    }

    async lock(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);

            await this.userService.lock(id);

            res.json({ success: true });
        } catch (err) {
            next(err);
        }
    }

    async unlock(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);

            await this.userService.unlock(id);

            res.json({ success: true });
        } catch (err) {
            next(err);
        }
    }

    async getActiveUsers(req: Request, res: Response, next: NextFunction) {
        try {
            const users = await this.userService.getActiveUsers();
            res.json(users);
        } catch (err) {
            next(err);
        }
    }

    async getLockedUsers(req: Request, res: Response, next: NextFunction) {
        try {
            const users = await this.userService.getLockedUsers();
            res.json(users);
        } catch (err) {
            next(err);
        }
    }

    async paginate(req: Request, res: Response, next: NextFunction) {
        try {
            const { page, limit, search, role } = req.query;

            let condition = '';
            const params: any[] = [];

            // search
            if (search) {
                condition += `(username LIKE ? OR email LIKE ?)`;
                params.push(`%${search}%`, `%${search}%`);
            }

            // role
            if (role) {
                condition += condition ? ' AND role = ?' : 'role = ?';
                params.push(role);
            }

            const options = {
                page: page ? Number(page) : 1,
                limit: limit ? Number(limit) : 10,
                condition,
                params
            };

            // ✅ QUAN TRỌNG: gọi service, KHÔNG gọi repository
            const result = await this.userService.paginate(options);

            res.json(result);
        } catch (err) {
            next(err);
        }
    }
}