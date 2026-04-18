import axios from 'axios';
import { useAuth } from '@/hooks/useAuth';

const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
    headers: { 'Content-Type': 'application/json' },
});

// Interceptor response: tự động refresh token nếu 401
apiClient.interceptors.response.use(
    response => response,
    async error => {
        const originalRequest = error.config;

        // Kiểm tra 401 và chưa retry
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            // Sử dụng useAuth hook để lấy authContext từ provider
            const { refreshToken, logout } = useAuth();  // Hook để lấy context auth từ AuthProvider

            const resetToken = localStorage.getItem('reset_token');
            if (resetToken && refreshToken) {
                try {
                    // Gọi refresh token từ context
                    const newToken = await refreshToken(resetToken);

                    if (newToken != null) {
                        localStorage.setItem('auth_token', newToken);
                        originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
                    }

                    // Sau khi refresh token, retry lại request
                    return apiClient(originalRequest);
                } catch (err) {
                    logout();  // Nếu refresh token thất bại, logout người dùng
                    return Promise.reject(error);
                }
            } else {
                logout();  // Nếu không có reset token, logout người dùng
            }
        }

        return Promise.reject(error);
    }
);

const shouldUseFormData = (data: any): boolean => {
    if (data instanceof FormData) return true;

    const hasFile = (obj: any): boolean => {
        if (!obj) return false;
        if (obj instanceof File || obj instanceof Blob) return true;

        if (Array.isArray(obj)) {
            return obj.some(hasFile);
        }

        if (typeof obj === 'object') {
            return Object.values(obj).some(hasFile);
        }

        return false;
    };

    return hasFile(data);
};

apiClient.interceptors.request.use((config) => {
    if (shouldUseFormData(config.data)) {
        delete config.headers['Content-Type'];
    } else {
        config.headers['Content-Type'] = 'application/json';
    }

    return config;
});

export default apiClient;