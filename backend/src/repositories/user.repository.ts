// backend/src/repositories/user.repository.ts
import { BaseRepository } from './base.repository';
import { User } from '../types';

export class UserRepository extends BaseRepository<User> {
    constructor() {
        super('users', 'id'); // 'users' là tên table
    }

    async findByEmail(email: string): Promise<User | null> {
        return this.findOneByCondition('email = ?', [email]);
    }

    async findByEmailOrUsername(identifier: string): Promise<User | null> {
        return this.findOneByCondition(
            'email = ? OR username = ?',
            [identifier, identifier]
        );
    }

    async findByEmployeeId(employeeId: number): Promise<User | null> {
        return this.findOneByCondition('employee_id = ?', [employeeId]);
    }
}