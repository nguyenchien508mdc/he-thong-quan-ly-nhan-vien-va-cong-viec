// backend/src/repositories/index.ts

import { TaskRepository } from './task.repository';
import { ProjectRepository } from './project.repository';
import { EmployeeRepository } from './employee.repository';
import { DepartmentRepository } from './department.repository';
import { UserRepository } from './user.repository';
import { AttendanceRepository } from './attendance.repository';
import { PerformanceReviewRepository } from './performanceReview.repository';
import { AssignmentRepository } from './assignment.repository';
import { NotificationRepository } from './notification.repository';
import { AssetRepository } from './asset.repository';
import { ActivityLogRepository } from './activityLog.repository';
import { LeaveRepository } from './leave.repository';
import { TaskProgressRepository } from './taskProgress.repository';


export const Repositories = {
    Task: new TaskRepository(),
    Project: new ProjectRepository(),
    Employee: new EmployeeRepository(),
    Department: new DepartmentRepository(),
    User: new UserRepository(),
    Leave: new LeaveRepository(),
    Attendance: new AttendanceRepository(),
    PerformanceReview: new PerformanceReviewRepository(),
    Assignment: new AssignmentRepository(),
    Notification: new NotificationRepository(),
    Asset: new AssetRepository(),
    ActivityLog: new ActivityLogRepository(),
    TaskProgress: new TaskProgressRepository(),
};