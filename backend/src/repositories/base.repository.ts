// backend\src\repositories\base.repository.ts
import sqlite3 from 'sqlite3';
import db from '../config/database';

type QueryParams = any[] | Record<string, any>;

export abstract class BaseRepository<T = any> {
    protected tableName: string;
    protected primaryKey: string;

    constructor(tableName: string, primaryKey: string = 'id') {
        this.tableName = tableName;
        this.primaryKey = primaryKey;
    }

    protected get database(): sqlite3.Database {
        return db.connect();
    }

    private toSnakeCase(key: string): string {
        return key
            // userId → user_id
            .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
            // USERID → user_id
            .replace(/([A-Z]+)/g, (match) => match.toLowerCase())
            // cleanup
            .replace(/_{2,}/g, '_')
            .toLowerCase();
    }

    private normalizeData(
        data: Partial<T>,
        options: { booleanFields?: string[] } = {}
    ): any {
        const result: any = {};

        for (const key of Object.keys(data)) {
            let value = (data as any)[key];

            if (value === undefined) continue;

            if (options.booleanFields?.includes(key) && typeof value === 'boolean') {
                value = value ? 1 : 0;
            }

            result[this.toSnakeCase(key)] = value;
        }

        return result;
    }

    // ==================== CORE QUERY METHODS ====================

    async run(
        query: string,
        params: QueryParams = []
    ): Promise<{ lastID: number; changes: number }> {
        return new Promise((resolve, reject) => {
            this.database.run(query, params, function (err) {
                if (err) {
                    return reject(err);
                }

                resolve({
                    lastID: this.lastID,
                    changes: this.changes
                });
            });
        });
    }

    async getOne<R = T>(query: string, params: QueryParams = []): Promise<R | null> {
        return new Promise((resolve, reject) => {
            this.database.get(query, params, (err, row) => {
                if (err) return reject(err);
                resolve(row as R || null);
            });
        });
    }

    async getAll<R = T>(query: string, params: QueryParams = []): Promise<R[]> {
        return new Promise((resolve, reject) => {
            this.database.all(query, params, (err, rows) => {
                if (err) return reject(err);
                resolve(rows as R[] || []);
            });
        });
    }

    async query<R = any>(query: string, params: QueryParams = []): Promise<R[]> {
        return this.getAll<R>(query, params);
    }

    // ==================== CRUD ====================

    async findById(id: number): Promise<T | null> {
        const query = `SELECT * FROM ${this.tableName} WHERE ${this.primaryKey} = ?`;
        return this.getOne(query, [id]);
    }

    async findAll(): Promise<T[]> {
        const query = `SELECT * FROM ${this.tableName}`;
        return this.getAll(query);
    }

    async create(data: Partial<T>): Promise<number> {

        const normalized = this.normalizeData(data);
        console.log('RAW:', data);
        console.log('NORMALIZED:', normalized);

        const keys = Object.keys(normalized);
        const values = Object.values(normalized);

        const placeholders = keys.map(() => '?').join(', ');
        const columns = keys.join(', ');

        const query = `
        INSERT INTO ${this.tableName} (${columns})
        VALUES (${placeholders})
    `;

        const result = await this.run(query, values);
        return result.lastID;
    }

    async update(id: number, data: Partial<T>): Promise<boolean> {
        const normalized = this.normalizeData(data);

        console.log('RAW:', data);
        console.log('NORMALIZED:', normalized);

        const keys = Object.keys(normalized);
        const values = Object.values(normalized);

        const setClause = keys.map(key => `${key} = ?`).join(', ');

        const query = `
        UPDATE ${this.tableName}
        SET ${setClause}
        WHERE ${this.primaryKey} = ?
    `;

        const result = await this.run(query, [...values, id]);
        return (result.changes ?? 0) > 0;
    }

    async delete(id: number): Promise<boolean> {
        const query = `DELETE FROM ${this.tableName} WHERE ${this.primaryKey} = ?`;
        const result = await this.run(query, [id]);
        return (result.changes ?? 0) > 0;
    }

    // ==================== ADVANCED ====================

    public async findByCondition(
        condition: string,
        params: QueryParams = [],
        orderBy?: string,
        limit?: number
    ): Promise<T[]> {
        let query = `SELECT * FROM ${this.tableName} WHERE ${condition}`;
        if (orderBy) query += ` ORDER BY ${orderBy}`;
        if (limit !== undefined) query += ` LIMIT ${limit}`;
        return this.getAll(query, params);
    }

    public async findOneByCondition(
        condition: string,
        params: QueryParams = [],
        orderBy?: string
    ): Promise<T | null> {
        let query = `SELECT * FROM ${this.tableName} WHERE ${condition}`;
        if (orderBy) query += ` ORDER BY ${orderBy}`;
        query += ' LIMIT 1';
        return this.getOne(query, params);
    }

    async count(condition?: string, params: QueryParams = []): Promise<number> {
        const query = `
            SELECT COUNT(*) as total 
            FROM ${this.tableName}
            ${condition ? `WHERE ${condition}` : ''}
        `;

        const result = await this.getOne<{ total: number }>(query, params);
        return result?.total || 0;
    }

    async paginate(options: {
        page?: number;
        limit?: number;
        condition?: string;
        params?: QueryParams;
        orderBy?: string;
    }): Promise<{
        data: T[];
        total: number;
        page: number;
        limit: number;
    }> {
        const page = options.page || 1;
        const limit = options.limit || 10;
        const offset = (page - 1) * limit;

        const condition = options.condition ? `WHERE ${options.condition}` : '';
        const orderBy = options.orderBy ? `ORDER BY ${options.orderBy}` : '';

        const dataQuery = `
        SELECT * FROM ${this.tableName}
        ${condition}
        ${orderBy}
        LIMIT ? OFFSET ?
    `;

        const countQuery = `
        SELECT COUNT(*) as total
        FROM ${this.tableName}
        ${condition}
    `;

        const baseParams =
            Array.isArray(options.params)
                ? options.params
                : options.params && typeof options.params === 'object'
                    ? Object.values(options.params)
                    : [];

        const dataParams = [...baseParams, limit, offset];

        const countParams = [...baseParams];

        const [data, countResult] = await Promise.all([
            this.getAll(dataQuery, dataParams),
            this.getOne<{ total: number }>(countQuery, countParams)
        ]);

        return {
            data,
            total: countResult?.total || 0,
            page,
            limit
        };
    }
}