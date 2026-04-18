// frontend/src/hooks/usePermissions.ts
import { useAuth } from "./useAuth";
import { useCallback, useMemo } from "react";

// Role definitions
export type UserRole =
    | 'super_admin'
    | 'admin'
    | 'hr_manager'
    | 'project_manager'
    | 'team_lead'
    | 'employee'
    | 'viewer';

export type Permission =
    | '*'
    | 'manage_users'
    | 'manage_employees'
    | 'view_employees'
    | 'manage_leaves'
    | 'manage_projects'
    | 'manage_tasks'
    | 'view_reports'
    | 'view_own_tasks'
    | 'update_own_tasks'
    | 'manage_departments'
    | 'manage_roles'
    | 'view_analytics'
    | 'export_data'
    | 'manage_security'
    | 'manage_settings';

// Role hierarchy (higher level inherits permissions from lower levels)
const roleHierarchy: Record<UserRole, UserRole[]> = {
    super_admin: ['super_admin', 'admin', 'hr_manager', 'project_manager', 'team_lead', 'employee', 'viewer'],
    admin: ['admin', 'hr_manager', 'project_manager', 'team_lead', 'employee', 'viewer'],
    hr_manager: ['hr_manager', 'project_manager', 'team_lead', 'employee', 'viewer'],
    project_manager: ['project_manager', 'team_lead', 'employee', 'viewer'],
    team_lead: ['team_lead', 'employee', 'viewer'],
    employee: ['employee', 'viewer'],
    viewer: ['viewer'],
};

// Role permissions mapping
const rolePermissions: Record<UserRole, Permission[]> = {
    super_admin: ['*'],
    admin: ['*'],
    hr_manager: [
        'manage_employees',
        'view_employees',
        'manage_leaves',
        'manage_departments',
        'view_reports',
        'export_data'
    ],
    project_manager: [
        'manage_projects',
        'manage_tasks',
        'view_employees',
        'view_reports'
    ],
    team_lead: [
        'manage_tasks',
        'view_employees',
        'view_reports'
    ],
    employee: [
        'view_own_tasks',
        'update_own_tasks'
    ],
    viewer: ['view_reports'],
};

// Permission groups for common scenarios
export const PermissionGroups = {
    employeeManagement: ['manage_employees', 'view_employees'],
    projectManagement: ['manage_projects', 'manage_tasks'],
    reporting: ['view_reports', 'export_data'],
    selfManagement: ['view_own_tasks', 'update_own_tasks'],
    fullAccess: ['*'],
} as const;

export interface UsePermissionsOptions {
    /** Enable role inheritance (default: true) */
    enableInheritance?: boolean;
    /** Custom permission resolver */
    customResolver?: (permission: Permission) => boolean;
}

export interface UsePermissionsReturn {
    /** Current user role */
    role: UserRole | null;
    /** Check if user has specific role */
    hasRole: (role: UserRole | UserRole[]) => boolean;
    /** Check if user has specific permission */
    hasPermission: (permission: Permission | Permission[]) => boolean;
    /** Check if user has any of the permissions */
    hasAnyPermission: (permissions: Permission[]) => boolean;
    /** Check if user has all permissions */
    hasAllPermissions: (permissions: Permission[]) => boolean;
    /** Get all permissions for current user */
    permissions: Permission[];
    /** Check if user is admin */
    isAdmin: boolean;
    /** Check if user is super admin */
    isSuperAdmin: boolean;
    /** Check if user can manage employees */
    canManageEmployees: boolean;
    /** Check if user can view employees */
    canViewEmployees: boolean;
    /** Check if user can manage projects */
    canManageProjects: boolean;
    /** Check if user can manage tasks */
    canManageTasks: boolean;
    /** Check if user can view reports */
    canViewReports: boolean;
    /** Check if user can export data */
    canExportData: boolean;
    /** Check if user can manage settings */
    canManageSettings: boolean;
    /** Check if user can manage roles */
    canManageRoles: boolean;
    /** Get user's role hierarchy */
    roleHierarchy: UserRole[];
}

export const usePermissions = (options: UsePermissionsOptions = {}): UsePermissionsReturn => {
    const { user } = useAuth();
    const { enableInheritance = true, customResolver } = options;

    const currentRole = user?.role as UserRole || null;

    // Get all permissions for a role (including inherited)
    const getRolePermissions = useCallback((role: UserRole): Permission[] => {
        const perms = rolePermissions[role] || [];

        if (enableInheritance && roleHierarchy[role]) {
            // Inherit permissions from lower roles
            const inheritedRoles = roleHierarchy[role].slice(1); // Skip self
            const inheritedPerms = inheritedRoles.flatMap(r => rolePermissions[r as UserRole] || []);
            return [...new Set([...perms, ...inheritedPerms])];
        }

        return perms;
    }, [enableInheritance]);

    // Get all permissions for current user
    const permissions = useMemo((): Permission[] => {
        if (!currentRole) return [];
        if (customResolver) {
            // If custom resolver is provided, we'll handle permissions differently
            return [];
        }
        return getRolePermissions(currentRole);
    }, [currentRole, customResolver, getRolePermissions]);

    // Check if user has a specific role
    const hasRole = useCallback((role: UserRole | UserRole[]): boolean => {
        if (!currentRole) return false;

        const roles = Array.isArray(role) ? role : [role];

        if (enableInheritance) {
            // Check if current role is in the hierarchy of any target role
            return roles.some(targetRole => {
                const hierarchy = roleHierarchy[targetRole];
                return hierarchy?.includes(currentRole) || currentRole === targetRole;
            });
        }

        return roles.includes(currentRole);
    }, [currentRole, enableInheritance]);

    // Check if user has a specific permission
    const hasPermission = useCallback((permission: Permission | Permission[]): boolean => {
        if (!currentRole) return false;

        // Custom resolver takes precedence
        if (customResolver) {
            if (Array.isArray(permission)) {
                return permission.some(p => customResolver(p));
            }
            return customResolver(permission);
        }

        const permissions_list = permissions;
        const targetPerms = Array.isArray(permission) ? permission : [permission];

        // Check for wildcard
        if (permissions_list.includes('*')) return true;

        return targetPerms.some(p => permissions_list.includes(p));
    }, [currentRole, permissions, customResolver]);

    // Check if user has any of the permissions
    const hasAnyPermission = useCallback((permissions_list: Permission[]): boolean => {
        return permissions_list.some(p => hasPermission(p));
    }, [hasPermission]);

    // Check if user has all permissions
    const hasAllPermissions = useCallback((permissions_list: Permission[]): boolean => {
        return permissions_list.every(p => hasPermission(p));
    }, [hasPermission]);

    // Get role hierarchy
    const roleHierarchyList = useMemo((): UserRole[] => {
        if (!currentRole) return [];
        return roleHierarchy[currentRole] || [currentRole];
    }, [currentRole]);

    // Computed permission checks
    const isAdmin = useMemo(() => hasRole(['admin', 'super_admin']), [hasRole]);
    const isSuperAdmin = useMemo(() => hasRole('super_admin'), [hasRole]);

    const canManageEmployees = useMemo(() => hasPermission('manage_employees'), [hasPermission]);
    const canViewEmployees = useMemo(() => hasPermission('view_employees'), [hasPermission]);
    const canManageProjects = useMemo(() => hasPermission('manage_projects'), [hasPermission]);
    const canManageTasks = useMemo(() => hasPermission('manage_tasks'), [hasPermission]);
    const canViewReports = useMemo(() => hasPermission('view_reports'), [hasPermission]);
    const canExportData = useMemo(() => hasPermission('export_data'), [hasPermission]);
    const canManageSettings = useMemo(() => hasPermission('manage_settings'), [hasPermission]);
    const canManageRoles = useMemo(() => hasPermission('manage_roles'), [hasPermission]);

    return {
        role: currentRole,
        hasRole,
        hasPermission,
        hasAnyPermission,
        hasAllPermissions,
        permissions,
        isAdmin,
        isSuperAdmin,
        canManageEmployees,
        canViewEmployees,
        canManageProjects,
        canManageTasks,
        canViewReports,
        canExportData,
        canManageSettings,
        canManageRoles,
        roleHierarchy: roleHierarchyList,
    };
};

// Higher-order component for permission-based rendering
export interface WithPermissionsProps {
    permissions?: Permission[];
    roles?: UserRole[];
    fallback?: React.ReactNode;
    children: React.ReactNode;
}

export const WithPermissions: React.FC<WithPermissionsProps> = ({
    permissions,
    roles,
    fallback = null,
    children,
}) => {
    const { hasPermission, hasRole } = usePermissions();

    const hasAccess =
        (!permissions || permissions.some(p => hasPermission(p))) &&
        (!roles || roles.some(r => hasRole(r)));

    return hasAccess ? children : fallback;
};

// Hook for checking permissions in components
export const useRouteGuard = (requiredPermissions?: Permission[], requiredRoles?: UserRole[]) => {
    const { hasPermission, hasRole, isAdmin } = usePermissions();

    const hasAccess = useCallback(() => {
        if (isAdmin) return true;

        if (requiredPermissions?.length) {
            const hasPerms = requiredPermissions.some(p => hasPermission(p));
            if (!hasPerms) return false;
        }

        if (requiredRoles?.length) {
            const hasRoles = requiredRoles.some(r => hasRole(r));
            if (!hasRoles) return false;
        }

        return true;
    }, [isAdmin, requiredPermissions, requiredRoles, hasPermission, hasRole]);

    return { hasAccess: hasAccess() };
};

export default usePermissions;