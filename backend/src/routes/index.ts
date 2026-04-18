// backend/src/routes/index.ts
import { Router } from 'express';
import authRoutes from './auth.routes';
import employeeRoutes from './employee.routes';
import departmentRoutes from './department.routes';
import projectRoutes from './project.routes';
import taskRoutes from './task.routes';
import taskProgressRoutes from './taskProgress.routes';
import assignmentRoutes from './assignment.routes';
import leaveRoutes from './leave.routes';
import attendanceRoutes from './attendance.routes';
import performanceReviewRoutes from './performanceReview.routes';
import assetRoutes from './asset.routes';
import notificationRoutes from './notification.routes';
import activityLogRoutes from './activityLog.routes';
import reportRoutes from './report.routes';
import userRouters from './user.routes';

const router = Router();

// ==================== AUTHENTICATION ====================
router.use('/auth', authRoutes);

// ==================== EMPLOYEE MANAGEMENT ====================
router.use('/employees', employeeRoutes);

// ==================== DEPARTMENT MANAGEMENT ====================
router.use('/departments', departmentRoutes);

// ==================== PROJECT MANAGEMENT ====================
router.use('/projects', projectRoutes);

// ==================== TASK MANAGEMENT ====================
router.use('/tasks', taskRoutes);

// ==================== TASK PROGRESS TRACKING ====================
router.use('/task-progress', taskProgressRoutes);

// ==================== ASSIGNMENT MANAGEMENT ====================
router.use('/assignments', assignmentRoutes);

// ==================== LEAVE MANAGEMENT ====================
router.use('/leaves', leaveRoutes);

// ==================== ATTENDANCE MANAGEMENT ====================
router.use('/attendance', attendanceRoutes);

// ==================== PERFORMANCE REVIEW ====================
router.use('/performance-reviews', performanceReviewRoutes);

// ==================== ASSET MANAGEMENT ====================
router.use('/assets', assetRoutes);

// ==================== NOTIFICATION MANAGEMENT ====================
router.use('/notifications', notificationRoutes);

// ==================== ACTIVITY LOG ====================
router.use('/activity-logs', activityLogRoutes);

// ==================== REPORTS ====================
router.use('/reports', reportRoutes);

// ==================== REPORTS ====================
router.use('/users', userRouters);


// ==================== HEALTH CHECK ====================
router.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// ==================== API VERSION INFO ====================
router.get('/', (req, res) => {
    res.json({
        name: 'HRM & Project Management API',
        version: '1.0.0',
        description: 'Backend API for Human Resource Management and Project Management System',
        endpoints: {
            auth: '/api/auth',
            users: '/api/users',
            employees: '/api/employees',
            departments: '/api/departments',
            projects: '/api/projects',
            tasks: '/api/tasks',
            'task-progress': '/api/task-progress',
            assignments: '/api/assignments',
            leaves: '/api/leaves',
            attendance: '/api/attendance',
            'performance-reviews': '/api/performance-reviews',
            assets: '/api/assets',
            notifications: '/api/notifications',
            'activity-logs': '/api/activity-logs',
            reports: '/api/reports',
            dashboard: '/api/dashboard',
            health: '/api/health'
        }
    });
});

export default router;