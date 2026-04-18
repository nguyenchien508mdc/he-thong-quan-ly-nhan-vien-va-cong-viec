import { BaseService } from './base.service';
import { UserRepository } from '../repositories/user.repository';
import { UserRole, User } from '../types'

export type CreateUserDTO = {
    username: string;
    email: string;
    passwordHash: string;
    fullName?: string;
    employeeId?: number;
    role: UserRole;
    permissions?: string;
    isActive?: boolean;
};

export type UpdateUserDTO = Partial<CreateUserDTO>;

export class UserService extends BaseService<User> {
    private repo: UserRepository;

    constructor() {
        const repository = new UserRepository();
        super(repository);
        this.repo = repository;
    }
    async createUser(data: CreateUserDTO): Promise<number> {
        const payload: Partial<User> = {
            username: data.username,
            email: data.email,
            password_hash: data.passwordHash,
            full_name: data.fullName,
            employee_id: data.employeeId,
            role: data.role,
            permissions: data.permissions ?? '[]',
            is_active: data.isActive ?? true,
            failed_login_attempts: 0,
            is_locked: false,
            created_at: new Date().toISOString(),
        };

        return this.create(payload);
    }

    async updateUser(userId: number, data: UpdateUserDTO): Promise<boolean> {
        const payload: Partial<User> = {
            ...(data.username && { username: data.username }),
            ...(data.email && { email: data.email }),
            ...(data.passwordHash && { password_hash: data.passwordHash }),
            ...(data.fullName && { full_name: data.fullName }),
            ...(data.employeeId && { employee_id: data.employeeId }),
            ...(data.role && { role: data.role }),
            ...(data.permissions && { permissions: data.permissions }),
            ...(data.isActive !== undefined && { is_active: data.isActive }),
        };

        return this.repository.update(userId, payload);
    }

    // =========================
    // BASIC QUERIES
    // =========================

    async findByEmail(email: string): Promise<User | null> {
        return this.findOneByCondition('email = ?', [email]);
    }

    async findByUsername(username: string): Promise<User | null> {
        return this.findOneByCondition('username = ?', [username]);
    }

    async findByEmployeeId(employeeId: number): Promise<User | null> {
        return this.findOneByCondition('employee_id = ?', [employeeId]);
    }

    // =========================
    // SECURITY / AUTH SUPPORT
    // =========================

    async setResetToken(
        userId: number,
        token: string,
        expires: string
    ): Promise<boolean> {
        return this.repository.update(userId, {
            reset_token: token,
            reset_token_expires: expires
        } as Partial<User>);
    }

    async clearResetToken(userId: number): Promise<boolean> {
        return this.repository.update(userId, {
            reset_token: null,
            reset_token_expires: null
        } as any);
    }

    async increaseFailedLogin(userId: number, current: number): Promise<boolean> {
        return this.repository.update(userId, {
            failed_login_attempts: current + 1
        } as Partial<User>);
    }

    async resetFailedLogin(userId: number): Promise<boolean> {
        return this.repository.update(userId, {
            failed_login_attempts: 0
        } as Partial<User>);
    }

    async updateLastLogin(userId: number, ip: string): Promise<boolean> {
        return this.repository.update(userId, {
            last_login: new Date().toISOString(),
            last_login_ip: ip
        } as Partial<User>);
    }

    // =========================
    // ROLE / PERMISSION
    // =========================

    async updateRole(userId: number, role: UserRole): Promise<boolean> {
        return this.repository.update(userId, { role } as Partial<User>);
    }

    async updatePermissions(userId: number, permissions: string[]): Promise<boolean> {
        return this.repository.update(userId, {
            permissions: JSON.stringify(permissions)
        } as Partial<User>);
    }

    // =========================
    // STATUS MANAGEMENT
    // =========================

    async deactivate(userId: number): Promise<boolean> {
        return this.repository.update(userId, {
            is_active: false
        } as Partial<User>);
    }

    async activate(userId: number): Promise<boolean> {
        return this.repository.update(userId, {
            is_active: true
        } as Partial<User>);
    }

    async lock(userId: number): Promise<boolean> {
        return this.repository.update(userId, {
            is_locked: true
        } as Partial<User>);
    }

    async unlock(userId: number): Promise<boolean> {
        return this.repository.update(userId, {
            is_locked: false,
            failed_login_attempts: 0
        } as Partial<User>);
    }

    // =========================
    // BUSINESS LOGIC
    // =========================

    async isEmailExists(email: string): Promise<boolean> {
        const user = await this.findByEmail(email);
        return !!user;
    }

    async isUsernameExists(username: string): Promise<boolean> {
        const user = await this.findByUsername(username);
        return !!user;
    }

    async getActiveUsers(): Promise<User[]> {
        return this.findByCondition('is_active = true');
    }

    async getLockedUsers(): Promise<User[]> {
        return this.findByCondition('is_locked = true');
    }

    async getUsersByRole(role: UserRole): Promise<User[]> {
        return this.findByCondition('role = ?', [role]);
    }
}