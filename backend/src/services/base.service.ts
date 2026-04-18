// backend/src/services/base.service.ts
import { BaseRepository } from '../repositories/base.repository';

export interface PaginateOptions {
    page?: number;
    limit?: number;
    condition?: string;
    params?: any[] | Record<string, any>;
    orderBy?: string;
}

export interface PaginateResult<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
}

export abstract class BaseService<T> {
    protected repository: BaseRepository<T>;

    constructor(repository: BaseRepository<T>) {
        this.repository = repository;
    }

    // ==================== CRUD ====================

    async findById(id: number): Promise<T | null> {
        return this.repository.findById(id);
    }

    async findAll(): Promise<T[]> {
        return this.repository.findAll();
    }

    async create(data: Partial<T>): Promise<number> {
        return this.repository.create(data);
    }

    async update(id: number, data: Partial<T>): Promise<boolean> {
        return this.repository.update(id, data);
    }

    async delete(id: number): Promise<boolean> {
        return this.repository.delete(id);
    }

    // ==================== Advanced ====================

    findByCondition = (condition: string, params?: any[] | Record<string, any>, orderBy?: string, limit?: number): Promise<T[]> =>
        this.repository.findByCondition(condition, params, orderBy, limit);

    findOneByCondition = (condition: string, params?: any[] | Record<string, any>, orderBy?: string): Promise<T | null> =>
        this.repository.findOneByCondition(condition, params, orderBy);

    async count(condition?: string, params?: any[] | Record<string, any>): Promise<number> {
        return this.repository.count(condition, params);
    }

    async paginate(options: PaginateOptions = {}): Promise<PaginateResult<T>> {
        return this.repository.paginate(options);
    }
}