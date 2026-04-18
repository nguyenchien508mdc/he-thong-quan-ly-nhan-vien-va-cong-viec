// frontend\src\api\auth.api.ts
import apiClient from '@/utils/apiClient';
import type {
    User,
    LoginDTO,
    AuthResponse,
    RegisterPayload,
    ChangePasswordDTO,
    ForgotPasswordDTO,
    ResetPasswordDTO,
    UpdateProfileDTO
} from '@/types';

// Lấy thông tin user hiện tại dựa vào token
export const getCurrentUser = async (): Promise<User> => {
    const res = await apiClient.get('/auth/me');
    return res.data.user;
};

// Đăng nhập
export const login = async (payload: LoginDTO): Promise<AuthResponse> => {
    const res = await apiClient.post('/auth/login', payload);
    return res.data;
};

// Đăng xuất
export const logout = async (): Promise<void> => {
    await apiClient.post('/auth/logout');
};

// Đăng ký user mới
export const register = async (payload: RegisterPayload): Promise<User> => {
    const res = await apiClient.post('/auth/register', payload);
    return res.data.user;
};

// Đổi mật khẩu
export const changePassword = async (payload: ChangePasswordDTO): Promise<void> => {
    await apiClient.post('/auth/change-password', payload);
};

// Yêu cầu quên mật khẩu
export const forgotPassword = async (payload: ForgotPasswordDTO): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.post('/auth/forgot-password', payload);
    return res.data;
};

// Reset mật khẩu bằng token
export const resetPassword = async (payload: ResetPasswordDTO): Promise<void> => {
    await apiClient.post('/auth/reset-password', payload);
};

// Cập nhật profile user (backend dùng /update-info)
export const updateProfile = async (payload: UpdateProfileDTO): Promise<User> => {
    const res = await apiClient.patch('/auth/update-info', payload);
    return res.data;
};

// Verify email (mới thêm, backend có /verify-email)
export const verifyEmail = async (token: string): Promise<void> => {
    await apiClient.get(`/auth/verify-email?token=${token}`);
};

// Refresh token (backend có /refresh-token)
export const refreshToken = async (resetToken: string): Promise<AuthResponse> => {
    const res = await apiClient.post('/auth/refresh-token', { resetToken });
    return res.data;
};