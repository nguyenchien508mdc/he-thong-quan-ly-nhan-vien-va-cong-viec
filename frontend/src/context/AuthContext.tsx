import React, {
    createContext,
    useState,
    useEffect,
    useRef,
    useCallback
} from "react";

import type { ReactNode } from "react";
import type { UserRole, AuthResponse, Employee } from "@/types";

import {
    login as apiLogin,
    getCurrentUser,
    refreshToken as apiRefreshToken
} from "@/api/auth.api";

import apiClient from "@/utils/apiClient";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { getMyProfile } from "@/api/employee.api";

export interface LoginDTO {
    identifier: string;
    password: string;
    rememberMe?: boolean;
}

export type SafeUser = {
    id: number;
    username: string;
    email: string;
    role: UserRole | string;
    full_name?: string | null;
    employee_id?: number | null;
};

export interface AuthContextType {
    user: SafeUser | null;
    employee: Employee | null;
    loading: boolean;
    employeeLoading: boolean;

    login: (payload: LoginDTO) => Promise<void>;
    logout: () => void;
    refreshToken: (token: string) => Promise<void>;
    refreshEmployee: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<SafeUser | null>(null);
    const [employee, setEmployee] = useState<Employee | null>(null);

    const [loading, setLoading] = useState(true);
    const [employeeLoading, setEmployeeLoading] = useState(false);

    const [token, setToken] = useLocalStorage<string | null>("access_token", null);
    const [identifier, setIdentifier] = useLocalStorage<string>("rememberedIdentifier", "");

    // 🧠 chống StrictMode + duplicate init
    const didInit = useRef(false);
    const fetchingUser = useRef(false);

    // =========================
    // FETCH EMPLOYEE
    // =========================
    const fetchEmployee = useCallback(async (employeeId?: number | null) => {
        if (!employeeId) {
            setEmployee(null);
            return;
        }

        setEmployeeLoading(true);
        try {
            const res: any = await getMyProfile();
            setEmployee(res.data);
        } catch (err) {
            console.error("fetchEmployee error:", err);
            setEmployee(null);
        } finally {
            setEmployeeLoading(false);
        }
    }, []);

    // =========================
    // SET USER + EMPLOYEE
    // =========================
    const setAuthUser = useCallback(async (userData: SafeUser) => {
        setUser(userData);
        await fetchEmployee(userData.employee_id);
    }, [fetchEmployee]);

    // =========================
    // INIT AUTH (FIX 429 ROOT CAUSE)
    // =========================
    useEffect(() => {
        const init = async () => {
            if (didInit.current) return;
            didInit.current = true;

            if (!token) {
                setLoading(false);
                return;
            }

            apiClient.defaults.headers.common["Authorization"] =
                `Bearer ${token}`;

            if (fetchingUser.current) return;
            fetchingUser.current = true;

            try {
                const userData = await getCurrentUser();
                await setAuthUser(userData);
            } catch (err) {
                console.error("initAuth error:", err);
                setUser(null);
                setEmployee(null);
            } finally {
                fetchingUser.current = false;
                setLoading(false);
            }
        };

        init();
    }, [token, setAuthUser]);

    // =========================
    // LOGIN
    // =========================
    const login = async (payload: LoginDTO) => {
        const data: AuthResponse = await apiLogin(payload);

        setToken(data.access_token);

        apiClient.defaults.headers.common["Authorization"] =
            `Bearer ${data.access_token}`;

        await setAuthUser(data.user);

        if (payload.rememberMe) {
            setIdentifier(payload.identifier);
        } else {
            setIdentifier("");
        }
    };

    // =========================
    // LOGOUT
    // =========================
    const logout = () => {
        setToken(null);
        setUser(null);
        setEmployee(null);
        delete apiClient.defaults.headers.common["Authorization"];
    };

    // =========================
    // REFRESH TOKEN
    // =========================
    const refreshToken = async (refreshTokenValue: string) => {
        try {
            const data = await apiRefreshToken(refreshTokenValue);

            setToken(data.access_token);
            apiClient.defaults.headers.common["Authorization"] =
                `Bearer ${data.access_token}`;

            const userData = await getCurrentUser();
            await setAuthUser(userData);

        } catch (err) {
            console.error("refreshToken error:", err);
            logout();
        }
    };

    // =========================
    // REFRESH EMPLOYEE ONLY
    // =========================
    const refreshEmployee = async () => {
        if (user?.employee_id) {
            await fetchEmployee(user.employee_id);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                employee,
                loading,
                employeeLoading,
                login,
                logout,
                refreshToken,
                refreshEmployee
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};