// backend/src/controllers/base.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseService, PaginateOptions } from '../services/base.service';

export abstract class BaseController<T> {
    protected service: BaseService<T>;

    constructor(service: BaseService<T>) {
        this.service = service;
    }

    // ==================== CRUD ====================

    async getById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const item = await this.service.findById(id);
            if (!item) return res.status(404).json({ message: 'Not found' });
            res.json(item);
        } catch (err) {
            next(err);
        }
    }

    async getAll(req: Request, res: Response, next: NextFunction) {
        try {
            const items = await this.service.findAll();
            res.json(items);
        } catch (err) {
            next(err);
        }
    }

    async create(req: Request, res: Response, next: NextFunction) {
        try {
            const data: Partial<T> = req.body;
            console.log('[CREATE] ', data);
            const id = await this.service.create(data);
            res.status(201).json({ id });
        } catch (err) {
            next(err);
        }
    }

    async update(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const data: Partial<T> = req.body;
            console.log('[UPDATE] ', data);
            const success = await this.service.update(id, data);
            if (!success) return res.status(404).json({ message: 'Not found' });
            res.json({ success });
        } catch (err) {
            next(err);
        }
    }

    async delete(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const success = await this.service.delete(id);
            if (!success) return res.status(404).json({ message: 'Not found' });
            res.json({ success });
        } catch (err) {
            next(err);
        }
    }

    // ==================== Pagination ====================

    async paginate(req: Request, res: Response, next: NextFunction) {
        try {
            const options: PaginateOptions = {
                page: req.query.page ? Number(req.query.page) : undefined,
                limit: req.query.limit ? Number(req.query.limit) : undefined,
                condition: req.query.condition as string | undefined,
                orderBy: req.query.orderBy as string | undefined,
                // params có thể parse từ query nếu muốn
            };
            const result = await this.service.paginate(options);
            res.json(result);
        } catch (err) {
            next(err);
        }
    }
}