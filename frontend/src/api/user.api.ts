import apiClient from '@/utils/apiClient';
import type { User, UserRole, PaginationParams } from '@/types';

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

/* =========================
   CRUD
========================= */

// Get all users
export const getAllUsers = async (): Promise<User[]> => {
    const res = await apiClient.get('/users');
    return res.data;
};

// Get user by id
export const getUserById = async (id: string): Promise<User> => {
    const res = await apiClient.get(`/users/${id}`);
    return res.data;
};

// Create user
export const createUser = async (payload: CreateUserDTO): Promise<User> => {
    const res = await apiClient.post('/users', payload);
    return res.data;
};

// Update user
export const updateUser = async (
    id: string,
    payload: UpdateUserDTO
): Promise<User> => {
    const res = await apiClient.put(`/users/${id}`, payload);
    return res.data;
};

// Delete user
export const deleteUser = async (id: string): Promise<void> => {
    const res = await apiClient.delete(`/users/${id}`);
    return res.data;
};

/* =========================
   BUSINESS APIs
========================= */

// Get by email
export const getUserByEmail = async (email: string): Promise<User> => {
    const res = await apiClient.get(`/users/email/${email}`);
    return res.data;
};

// Get by role
export const getUsersByRole = async (role: UserRole): Promise<User[]> => {
    const res = await apiClient.get(`/users/role/${role}`);
    return res.data;
};

// Get active users
export const getActiveUsers = async (): Promise<User[]> => {
    const res = await apiClient.get('/users/active/list');
    return res.data;
};

// Get locked users
export const getLockedUsers = async (): Promise<User[]> => {
    const res = await apiClient.get('/users/locked/list');
    return res.data;
};

/* =========================
   STATUS MANAGEMENT
========================= */

// Activate user
export const activateUser = async (id: string): Promise<{ success: boolean }> => {
    const res = await apiClient.patch(`/users/${id}/activate`);
    return res.data;
};

// Deactivate user
export const deactivateUser = async (id: string): Promise<{ success: boolean }> => {
    const res = await apiClient.patch(`/users/${id}/deactivate`);
    return res.data;
};

// Lock user
export const lockUser = async (id: string): Promise<{ success: boolean }> => {
    const res = await apiClient.patch(`/users/${id}/lock`);
    return res.data;
};

// Unlock user
export const unlockUser = async (id: string): Promise<{ success: boolean }> => {
    const res = await apiClient.patch(`/users/${id}/unlock`);
    return res.data;
};

export const getPaginatedUsers = async (params: PaginationParams) => {
    const res = await apiClient.get('/users/paginated', {
        params: {
            page: params.page,
            limit: params.limit,
            search: params.search,
            role: params.role,
        }
    });

    return {
        data: res.data.data,
        total: res.data.total
    };
};