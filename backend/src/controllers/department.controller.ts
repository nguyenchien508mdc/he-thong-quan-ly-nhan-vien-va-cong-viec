// backend/src/controllers/department.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { DepartmentService } from '../services/department.service';
import { Department } from '../types';

export class DepartmentController extends BaseController<Department> {
    private departmentService: DepartmentService;

    constructor(departmentService: DepartmentService) {
        super(departmentService);
        this.departmentService = departmentService;
    }

    // ==================== DEPARTMENT MANAGEMENT ====================

    /**
     * Tạo phòng ban mới
     * POST /api/departments
     */
    async createDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const department = await this.departmentService.createDepartment({
                ...req.body,
                createdBy: req.user?.id
            });
            res.status(201).json({
                success: true,
                data: department,
                message: 'Department created successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cập nhật phòng ban
     * PUT /api/departments/:id
     */
    async updateDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const department = await this.departmentService.updateDepartment(
                id,
                req.body,
                req.user?.id
            );

            if (!department) {
                return res.status(404).json({
                    success: false,
                    message: 'Department not found'
                });
            }

            res.json({
                success: true,
                data: department,
                message: 'Department updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Xóa phòng ban
     * DELETE /api/departments/:id
     */
    async deleteDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const force = req.query.force === 'true';

            const deleted = await this.departmentService.deleteDepartment(
                id,
                force,
                req.user?.id
            );

            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: 'Department not found or cannot be deleted'
                });
            }

            res.json({
                success: true,
                message: 'Department deleted successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy chi tiết phòng ban
     * GET /api/departments/:id
     */
    async getDepartmentById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const department = await this.departmentService.findById(id);

            if (!department) {
                return res.status(404).json({
                    success: false,
                    message: 'Department not found'
                });
            }

            res.json({
                success: true,
                data: department
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tất cả phòng ban
     * GET /api/departments
     */
    async getAllDepartments(req: Request, res: Response, next: NextFunction) {
        try {
            const departments = await this.departmentService.findAll();
            res.json({
                success: true,
                data: departments,
                count: departments.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== DETAILED QUERIES ====================

    /**
     * Lấy chi tiết phòng ban kèm thông tin liên quan
     * GET /api/departments/:id/details
     */
    async getDepartmentDetails(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const details = await this.departmentService.getDepartmentDetails(id);

            if (!details) {
                return res.status(404).json({
                    success: false,
                    message: 'Department not found'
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
     * Lấy cây phòng ban (hierarchical tree)
     * GET /api/departments/tree
     */
    async getDepartmentTree(req: Request, res: Response, next: NextFunction) {
        try {
            const tree = await this.departmentService.getDepartmentTree();
            res.json({
                success: true,
                data: tree
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tất cả phòng ban kèm thống kê
     * GET /api/departments/with-stats
     */
    async getAllDepartmentsWithStats(req: Request, res: Response, next: NextFunction) {
        try {
            const departments = await this.departmentService.getAllDepartmentsWithStats();
            res.json({
                success: true,
                data: departments,
                count: departments.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy danh sách nhân viên trong phòng ban
     * GET /api/departments/:id/employees
     */
    async getDepartmentEmployees(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const employees = await this.departmentService.getDepartmentEmployees(id);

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
     * Lấy danh sách dự án của phòng ban
     * GET /api/departments/:id/projects
     */
    async getDepartmentProjects(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const projects = await this.departmentService.getDepartmentProjects(id);

            res.json({
                success: true,
                data: projects,
                count: projects.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== QUERY BY CRITERIA ====================

    /**
     * Lấy phòng ban theo manager
     * GET /api/departments/manager/:managerId
     */
    async getDepartmentsByManager(req: Request, res: Response, next: NextFunction) {
        try {
            const managerId = Number(req.params.managerId);
            const departments = await this.departmentService.getDepartmentsByManager(managerId);

            res.json({
                success: true,
                data: departments,
                count: departments.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy phòng ban theo trạng thái
     * GET /api/departments/status/:status
     */
    async getDepartmentsByStatus(req: Request<{ status: string }>, res: Response, next: NextFunction) {
        try {
            const { status } = req.params;
            const departments = await this.departmentService.getDepartmentsByStatus(status);

            res.json({
                success: true,
                data: departments,
                count: departments.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy phòng ban theo mã
     * GET /api/departments/code/:code
     */
    async getDepartmentByCode(req: Request, res: Response, next: NextFunction) {
        try {
            const { code } = req.params;
            const department = await this.departmentService.findOneByCondition('code = ?', [code]);

            if (!department) {
                return res.status(404).json({
                    success: false,
                    message: 'Department not found'
                });
            }

            res.json({
                success: true,
                data: department
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== SEARCH ====================

    /**
     * Tìm kiếm phòng ban nâng cao
     * GET /api/departments/search
     */
    async searchDepartments(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                keyword: req.query.keyword as string,
                code: req.query.code as string,
                name: req.query.name as string,
                status: req.query.status as string,
                managerId: req.query.managerId ? Number(req.query.managerId) : undefined,
                minBudget: req.query.minBudget ? Number(req.query.minBudget) : undefined,
                maxBudget: req.query.maxBudget ? Number(req.query.maxBudget) : undefined,
                hasParent: req.query.hasParent === 'true' ? true :
                    req.query.hasParent === 'false' ? false : undefined,
                hasChildren: req.query.hasChildren === 'true' ? true :
                    req.query.hasChildren === 'false' ? false : undefined
            };

            const departments = await this.departmentService.searchDepartments(filters);

            res.json({
                success: true,
                data: departments,
                count: departments.length,
                filters
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATISTICS ====================

    /**
     * Lấy thống kê phòng ban tổng quan
     * GET /api/departments/stats
     */
    async getDepartmentStats(req: Request, res: Response, next: NextFunction) {
        try {
            const stats = await this.departmentService.getDepartmentStats();
            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê ngân sách
     * GET /api/departments/budget-stats
     */
    async getBudgetStats(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = req.query.departmentId ? Number(req.query.departmentId) : undefined;
            const stats = await this.departmentService.getBudgetStats(departmentId);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê hiệu suất phòng ban
     * GET /api/departments/performance
     */
    async getDepartmentPerformance(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const performance = await this.departmentService.getDepartmentPerformance(
                startDate as string,
                endDate as string
            );

            res.json({
                success: true,
                data: performance,
                period: { startDate, endDate }
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy top phòng ban lớn nhất
     * GET /api/departments/largest
     */
    async getLargestDepartments(req: Request, res: Response, next: NextFunction) {
        try {
            const limit = req.query.limit ? Number(req.query.limit) : 5;
            const departments = await this.departmentService.getLargestDepartments(limit);

            res.json({
                success: true,
                data: departments,
                limit
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê chi phí lương
     * GET /api/departments/salary-costs
     */
    async getSalaryCostStats(req: Request, res: Response, next: NextFunction) {
        try {
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
            const month = req.query.month ? Number(req.query.month) : undefined;

            const stats = await this.departmentService.getSalaryCostStats(year, month);

            res.json({
                success: true,
                data: stats,
                year,
                month
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== BUSINESS OPERATIONS ====================

    /**
     * Cập nhật ngân sách phòng ban
     * PUT /api/departments/:id/budget
     */
    async updateBudget(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { budget } = req.body;

            if (budget === undefined) {
                return res.status(400).json({
                    success: false,
                    message: 'Budget is required'
                });
            }

            const department = await this.departmentService.updateBudget(
                id,
                budget,
                req.user?.id
            );

            if (!department) {
                return res.status(404).json({
                    success: false,
                    message: 'Department not found'
                });
            }

            res.json({
                success: true,
                data: department,
                message: 'Budget updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Thay đổi trưởng phòng
     * PUT /api/departments/:id/manager
     */
    async changeManager(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { managerId } = req.body;

            const department = await this.departmentService.changeManager(
                id,
                managerId,
                req.user?.id
            );

            if (!department) {
                return res.status(404).json({
                    success: false,
                    message: 'Department not found'
                });
            }

            res.json({
                success: true,
                data: department,
                message: 'Department manager changed successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gộp phòng ban
     * POST /api/departments/merge
     */
    async mergeDepartments(req: Request, res: Response, next: NextFunction) {
        try {
            const { sourceId, targetId } = req.body;

            if (!sourceId || !targetId) {
                return res.status(400).json({
                    success: false,
                    message: 'sourceId and targetId are required'
                });
            }

            const result = await this.departmentService.mergeDepartments(
                sourceId,
                targetId,
                req.user?.id
            );

            res.json({
                success: true,
                data: result,
                message: 'Departments merged successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Kích hoạt phòng ban
     * POST /api/departments/:id/activate
     */
    async activateDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const department = await this.departmentService.activateDepartment(id, req.user?.id);

            if (!department) {
                return res.status(404).json({
                    success: false,
                    message: 'Department not found'
                });
            }

            res.json({
                success: true,
                data: department,
                message: 'Department activated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Vô hiệu hóa phòng ban
     * POST /api/departments/:id/deactivate
     */
    async deactivateDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { reason } = req.body;

            const department = await this.departmentService.deactivateDepartment(
                id,
                reason,
                req.user?.id
            );

            if (!department) {
                return res.status(404).json({
                    success: false,
                    message: 'Department not found'
                });
            }

            res.json({
                success: true,
                data: department,
                message: 'Department deactivated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== EXPORT ====================

    /**
     * Export danh sách phòng ban ra CSV
     * GET /api/departments/export/csv
     */
    async exportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                keyword: req.query.keyword as string,
                status: req.query.status as string
            };

            const csv = await this.departmentService.exportToCsv(filters);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=departments.csv');
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    /**
     * Lấy danh sách phòng ban có phân trang
     * GET /api/departments/paginated
     */
    async getPaginatedDepartments(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const filters = {
                status: req.query.status as string,
                keyword: req.query.keyword as string,
                parentDepartmentId: req.query.parentDepartmentId ?
                    (req.query.parentDepartmentId === 'null' ? null : Number(req.query.parentDepartmentId)) : undefined
            };

            const result = await this.departmentService.getPaginatedDepartments(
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

export default DepartmentController;