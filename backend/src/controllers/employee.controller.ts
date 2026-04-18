// backend/src/controllers/employee.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { EmployeeService } from '../services/employee.service';
import { Employee } from '../types';

export class EmployeeController extends BaseController<Employee> {
    private employeeService: EmployeeService;

    constructor(employeeService: EmployeeService) {
        super(employeeService);
        this.employeeService = employeeService;
    }

    // ==================== EMPLOYEE MANAGEMENT ====================

    /**
     * Tạo nhân viên mới
     * POST /api/employees
     */
    async createEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const employee = await this.employeeService.createEmployee({
                ...req.body,
                createdBy: req.user?.id
            });
            res.status(201).json({
                success: true,
                data: employee,
                message: 'Employee created successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cập nhật nhân viên
     * PUT /api/employees/:id
     */
    async updateEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);

            if (req.file) {
                req.body.avatar_url = `/uploads/${req.file.filename}`;
            }

            const employee = await this.employeeService.updateEmployee(
                id,
                req.body,
                req.user?.id
            );

            if (!employee) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            res.json({
                success: true,
                data: employee,
                message: 'Employee updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Xóa nhân viên (soft delete)
     * DELETE /api/employees/:id
     */
    async deleteEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { reason } = req.body;

            const deleted = await this.employeeService.deleteEmployee(
                id,
                reason,
                req.user?.id
            );

            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found or cannot be deleted'
                });
            }

            res.json({
                success: true,
                message: 'Employee terminated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy chi tiết nhân viên
     * GET /api/employees/:id
     */
    async getEmployeeById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const employee = await this.employeeService.findById(id);

            if (!employee) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            res.json({
                success: true,
                data: employee
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tất cả nhân viên
     * GET /api/employees
     */
    async getAllEmployees(req: Request, res: Response, next: NextFunction) {
        try {
            const employees = await this.employeeService.findAll();
            res.json({
                success: true,
                data: employees,
                count: employees.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== DETAILED QUERIES ====================

    /**
     * Lấy chi tiết nhân viên kèm thông tin liên quan
     * GET /api/employees/:id/details
     */
    async getEmployeeDetails(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const details = await this.employeeService.getEmployeeDetails(id);

            if (!details) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            res.json({
                success: true,
                data: details
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thông tin của chính mình
     * GET /api/employees/me
     */
    async getMyProfile(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const details = await this.employeeService.getEmployeeDetails(employeeId);

            res.json({
                success: true,
                data: details
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cập nhật thông tin của chính mình
     * PUT /api/employees/me
     */
    async updateMyProfile(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            // Không cho phép cập nhật các field nhạy cảm
            const allowedFields = ['phone', 'address', 'bank_account', 'bank_name', 'emergency_contact_name', 'emergency_contact_phone'];
            const updateData: any = {};

            for (const field of allowedFields) {
                if (req.body[field] !== undefined) {
                    updateData[field] = req.body[field];
                }
            }

            const employee = await this.employeeService.updateEmployee(
                employeeId,
                updateData,
                req.user?.id
            );

            res.json({
                success: true,
                data: employee,
                message: 'Profile updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== QUERY BY CRITERIA ====================

    /**
     * Lấy nhân viên theo phòng ban
     * GET /api/employees/department/:departmentId
     */
    async getEmployeesByDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = Number(req.params.departmentId);
            const employees = await this.employeeService.getEmployeesByDepartment(departmentId);

            res.json({
                success: true,
                data: employees,
                count: employees.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy nhân viên theo manager
     * GET /api/employees/manager/:managerId
     */
    async getEmployeesByManager(req: Request, res: Response, next: NextFunction) {
        try {
            const managerId = Number(req.params.managerId);
            const employees = await this.employeeService.getEmployeesByManager(managerId);

            res.json({
                success: true,
                data: employees,
                count: employees.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy cấp dưới của manager
     * GET /api/employees/:id/subordinates
     */
    async getSubordinates(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const recursive = req.query.recursive === 'true';

            const subordinates = await this.employeeService.getSubordinates(id, recursive);

            res.json({
                success: true,
                data: subordinates,
                count: subordinates.length,
                recursive
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy cấp trên của nhân viên
     * GET /api/employees/:id/manager-chain
     */
    async getManagerChain(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const managerChain = await this.employeeService.getManagerChain(id);

            res.json({
                success: true,
                data: managerChain,
                count: managerChain.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy nhân viên theo trạng thái
     * GET /api/employees/status/:status
     */
    async getEmployeesByStatus(req: Request, res: Response, next: NextFunction) {
        try {
            const { status } = req.params;
            const employees = await this.employeeService.findByCondition('status = ?', [status]);

            res.json({
                success: true,
                data: employees,
                count: employees.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy nhân viên theo email hoặc code
     * GET /api/employees/search/identifier
     */
    async findByIdentifier(req: Request, res: Response, next: NextFunction) {
        try {
            const { identifier } = req.query;

            if (!identifier) {
                return res.status(400).json({
                    success: false,
                    message: 'identifier is required'
                });
            }

            const employee = await this.employeeService.findOneByCondition(
                'email = ? OR employee_code = ?',
                [identifier, identifier]
            );

            if (!employee) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            res.json({
                success: true,
                data: employee
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy nhân viên theo kỹ năng
     * GET /api/employees/skill/:skill
     */
    async getEmployeesBySkill(req: Request<{ skill: string }>, res: Response, next: NextFunction) {
        try {
            const { skill } = req.params;
            const employees = await this.employeeService.getEmployeesBySkill(skill);

            res.json({
                success: true,
                data: employees,
                count: employees.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== SPECIAL LISTS ====================

    /**
     * Lấy nhân viên sắp hết hạn hợp đồng
     * GET /api/employees/contract-expiring
     */
    async getContractExpiringSoon(req: Request, res: Response, next: NextFunction) {
        try {
            const days = req.query.days ? Number(req.query.days) : 30;
            const employees = await this.employeeService.getContractExpiringSoon(days);

            res.json({
                success: true,
                data: employees,
                count: employees.length,
                days
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy nhân viên đang thử việc
     * GET /api/employees/probation
     */
    async getProbationEmployees(req: Request, res: Response, next: NextFunction) {
        try {
            const employees = await this.employeeService.getProbationEmployees();

            res.json({
                success: true,
                data: employees,
                count: employees.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy nhân viên sinh nhật trong tháng
     * GET /api/employees/birthday-this-month
     */
    async getBirthdayThisMonth(req: Request, res: Response, next: NextFunction) {
        try {
            const employees = await this.employeeService.getBirthdayThisMonth();

            res.json({
                success: true,
                data: employees,
                count: employees.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== SEARCH ====================

    /**
     * Tìm kiếm nhân viên nâng cao
     * GET /api/employees/search
     */
    async searchEmployees(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                keyword: req.query.keyword as string,
                departmentId: req.query.departmentId ? Number(req.query.departmentId) : undefined,
                managerId: req.query.managerId ? Number(req.query.managerId) : undefined,
                status: req.query.status as string,
                position: req.query.position as string,
                level: req.query.level as string,
                contractType: req.query.contractType as string,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string
            };

            const employees = await this.employeeService.searchEmployees(filters);

            res.json({
                success: true,
                data: employees,
                count: employees.length,
                filters
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATISTICS ====================

    /**
     * Lấy thống kê nhân viên tổng quan
     * GET /api/employees/stats
     */
    async getEmployeeStats(req: Request, res: Response, next: NextFunction) {
        try {
            const stats = await this.employeeService.getEmployeeStats();
            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê nhân viên theo phòng ban
     * GET /api/employees/stats/by-department
     */
    async getEmployeeSummaryByDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const stats = await this.employeeService.getEmployeeSummaryByDepartment();
            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê nhân viên theo độ tuổi
     * GET /api/employees/stats/by-age
     */
    async getAgeStats(req: Request, res: Response, next: NextFunction) {
        try {
            const stats = await this.employeeService.getAgeStats();
            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy turnover rate
     * GET /api/employees/stats/turnover
     */
    async getTurnoverRate(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const stats = await this.employeeService.getTurnoverRate(
                startDate as string,
                endDate as string
            );

            res.json({
                success: true,
                data: stats,
                period: { startDate, endDate }
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== BUSINESS OPERATIONS ====================

    /**
     * Chuyển phòng ban cho nhân viên
     * POST /api/employees/:id/transfer-department
     */
    async transferDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { departmentId, reason } = req.body;

            if (!departmentId) {
                return res.status(400).json({
                    success: false,
                    message: 'departmentId is required'
                });
            }

            const employee = await this.employeeService.transferDepartment(
                id,
                departmentId,
                reason,
                req.user?.id
            );

            if (!employee) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            res.json({
                success: true,
                data: employee,
                message: 'Department transferred successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Thăng chức cho nhân viên
     * POST /api/employees/:id/promote
     */
    async promoteEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { position, level, salary } = req.body;

            if (!position || !level) {
                return res.status(400).json({
                    success: false,
                    message: 'position and level are required'
                });
            }

            const employee = await this.employeeService.promoteEmployee(
                id,
                position,
                level,
                salary,
                req.user?.id
            );

            if (!employee) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            res.json({
                success: true,
                data: employee,
                message: 'Employee promoted successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Nhân viên nghỉ việc
     * POST /api/employees/:id/resign
     */
    async resignEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { resignationDate, reason } = req.body;

            if (!resignationDate) {
                return res.status(400).json({
                    success: false,
                    message: 'resignationDate is required'
                });
            }

            const employee = await this.employeeService.resignEmployee(
                id,
                new Date(resignationDate),
                reason,
                req.user?.id
            );

            if (!employee) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            res.json({
                success: true,
                data: employee,
                message: 'Employee resigned successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Thêm kỹ năng cho nhân viên
     * POST /api/employees/:id/skills
     */
    async addSkill(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { skill } = req.body;

            if (!skill) {
                return res.status(400).json({
                    success: false,
                    message: 'skill is required'
                });
            }

            const employee = await this.employeeService.addSkill(id, skill, req.user?.id);

            if (!employee) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            res.json({
                success: true,
                data: employee,
                message: 'Skill added successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Xóa kỹ năng của nhân viên
     * DELETE /api/employees/:id/skills/:skill
     */
    async removeSkill(req: Request<{ id: string; skill: string }>, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { skill } = req.params;

            const employee = await this.employeeService.removeSkill(id, skill, req.user?.id);

            if (!employee) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            res.json({
                success: true,
                data: employee,
                message: 'Skill removed successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== EXPORT ====================

    /**
     * Export danh sách nhân viên ra CSV
     * GET /api/employees/export/csv
     */
    async exportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                keyword: req.query.keyword as string,
                departmentId: req.query.departmentId ? Number(req.query.departmentId) : undefined,
                status: req.query.status as string
            };

            const csv = await this.employeeService.exportToCsv(filters);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=employees.csv');
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    /**
     * Lấy danh sách nhân viên có phân trang
     * GET /api/employees/paginated
     */
    async getPaginatedEmployees(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const filters = {
                departmentId: req.query.departmentId ? Number(req.query.departmentId) : undefined,
                status: req.query.status as string,
                keyword: req.query.keyword as string
            };

            const result = await this.employeeService.getPaginatedEmployees(
                page,
                limit,
                filters
            );

            res.json({
                success: true,
                data: result
            });
        } catch (err: any) {
            next(err);
        }
    }
}

export default EmployeeController;