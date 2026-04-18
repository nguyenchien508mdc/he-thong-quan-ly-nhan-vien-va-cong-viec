// frontend/src/hooks/useAuth.ts
import { useContext } from "react";
import { AuthContext } from "@/context/AuthContext";

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used within AuthProvider");
    }

    return context;
};

export const useCurrentUser = () => {
    const { user, employee, loading, employeeLoading } = useAuth();

    return {
        user,
        employee,
        loading,
        employeeLoading,
        isAuthenticated: !!user
    };
};

export const useUserRole = () => {
    const { user } = useAuth();

    return {
        role: user?.role ?? null,
        isAdmin: user?.role === "admin" || user?.role === "super_admin",
        isHR: user?.role === "hr_manager",
        isManager:
            user?.role === "project_manager" ||
            user?.role === "team_lead",
        isEmployee: user?.role === "employee"
    };
};

export default useAuth;