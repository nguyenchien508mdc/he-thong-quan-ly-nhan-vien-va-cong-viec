import { useState } from 'react';
import { ReportAPI } from '@/api';

const ReportTester: React.FC = () => {
    const [employeeId, setEmployeeId] = useState('1');
    const [departmentId, setDepartmentId] = useState('1');
    const [projectId, setProjectId] = useState('1');

    const [month, setMonth] = useState('4');
    const [year, setYear] = useState('2026');

    const [startDate, setStartDate] = useState('2026-01-01');
    const [endDate, setEndDate] = useState('2026-01-31');

    const [response, setResponse] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const run = async (fn: () => Promise<any>) => {
        setLoading(true);
        setError(null);
        setResponse(null);

        try {
            const res = await fn();
            setResponse(res);
        } catch (err: any) {
            setError(err.message || 'Error');
        } finally {
            setLoading(false);
        }
    };

    const download = async (fn: () => Promise<Blob>) => {
        setLoading(true);
        setError(null);

        try {
            const blob = await fn();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'report.csv';
            a.click();
            URL.revokeObjectURL(url);
        } catch (err: any) {
            setError(err.message || 'Download error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
            <h2>Report API Tester</h2>

            {/* INPUTS */}
            <div style={{ display: 'grid', gap: 8, maxWidth: 400 }}>
                <input value={employeeId} onChange={e => setEmployeeId(e.target.value)} placeholder="Employee ID" />
                <input value={departmentId} onChange={e => setDepartmentId(e.target.value)} placeholder="Department ID" />
                <input value={projectId} onChange={e => setProjectId(e.target.value)} placeholder="Project ID" />

                <input value={month} onChange={e => setMonth(e.target.value)} placeholder="Month" />
                <input value={year} onChange={e => setYear(e.target.value)} placeholder="Year" />

                <input value={startDate} onChange={e => setStartDate(e.target.value)} placeholder="Start Date" />
                <input value={endDate} onChange={e => setEndDate(e.target.value)} placeholder="End Date" />
            </div>

            {/* BUTTONS */}
            <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 10 }}>

                <button onClick={() =>
                    run(() => ReportAPI.getExecutiveSummary({ startDate, endDate }))
                }>
                    Executive Summary
                </button>

                <button onClick={() =>
                    run(() => ReportAPI.getEmployeeReport(employeeId, { startDate, endDate }))
                }>
                    Employee Report
                </button>

                <button onClick={() =>
                    run(() => ReportAPI.getMyReport({ startDate, endDate }))
                }>
                    My Report
                </button>

                <button onClick={() =>
                    run(() => ReportAPI.getAllEmployeesReport({ startDate, endDate }))
                }>
                    All Employees
                </button>

                <button onClick={() =>
                    run(() => ReportAPI.getDepartmentReport(departmentId))
                }>
                    Department Report
                </button>

                <button onClick={() =>
                    run(() => ReportAPI.getProjectReport(projectId))
                }>
                    Project Report
                </button>

                <button onClick={() =>
                    run(() => ReportAPI.getDepartmentAttendanceReport(departmentId, month, year))
                }>
                    Dept Attendance
                </button>

                <button onClick={() =>
                    run(() => ReportAPI.getDepartmentPerformanceReport(departmentId, year))
                }>
                    Dept Performance
                </button>

                <button onClick={() =>
                    run(() => ReportAPI.getLeaveSummaryReport(year))
                }>
                    Leave Summary
                </button>

                <button onClick={() =>
                    run(() => ReportAPI.getFinancialReport(year))
                }>
                    Financial
                </button>

                <button onClick={() =>
                    run(() => ReportAPI.generateCompanyReport({ startDate, endDate }))
                }>
                    Company Report
                </button>

                {/* DOWNLOADS */}
                <button onClick={() =>
                    download(() => ReportAPI.exportEmployeeReportToCsv(employeeId, { startDate, endDate }))
                }>
                    Export Employee CSV
                </button>

                <button onClick={() =>
                    download(() => ReportAPI.exportCompanyReportToCsv({ startDate, endDate }))
                }>
                    Export Company CSV
                </button>
            </div>

            {/* STATUS */}
            <div style={{ marginTop: 20 }}>
                {loading && <p>Loading...</p>}
                {error && <pre style={{ color: 'red' }}>{error}</pre>}

                {response && (
                    <>
                        <h4>Response:</h4>
                        <pre style={{ background: '#eee', padding: 10 }}>
                            {JSON.stringify(response, null, 2)}
                        </pre>
                    </>
                )}
            </div>
        </div>
    );
};

export default ReportTester;