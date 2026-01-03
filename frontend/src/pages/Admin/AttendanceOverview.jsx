import { useState, useEffect } from 'react';
import { attendanceAPI, employeeAPI } from '../../services/api';
import { format } from 'date-fns';

const AttendanceOverview = () => {
    const [loading, setLoading] = useState(true);
    const [attendance, setAttendance] = useState([]);
    const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [filterDepartment, setFilterDepartment] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [departments, setDepartments] = useState([]);

    useEffect(() => {
        loadData();
    }, [selectedDate, filterDepartment, filterStatus]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [attendanceRes, deptRes] = await Promise.all([
                attendanceAPI.getOverview({
                    date: selectedDate,
                    department: filterDepartment || undefined,
                    status: filterStatus || undefined,
                }),
                employeeAPI.getDepartments(),
            ]);

            setAttendance(attendanceRes.data?.results || attendanceRes.data || []);
            setDepartments(deptRes.data || []);
        } catch (error) {
            console.error('Error loading attendance:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            PRESENT: { class: 'badge-success', label: 'Present', icon: '🟢' },
            ABSENT: { class: 'badge-error', label: 'Absent', icon: '🔴' },
            HALF_DAY: { class: 'badge-warning', label: 'Half Day', icon: '🟠' },
            LEAVE: { class: 'badge-primary', label: 'On Leave', icon: '✈️' },
        };
        const config = statusMap[status] || { class: 'badge-gray', label: status, icon: '⚪' };
        return (
            <span className={`badge ${config.class}`}>
                {config.icon} {config.label}
            </span>
        );
    };

    const stats = {
        total: attendance.length,
        present: attendance.filter(a => a.status === 'PRESENT').length,
        absent: attendance.filter(a => a.status === 'ABSENT').length,
        leave: attendance.filter(a => a.status === 'LEAVE').length,
        halfDay: attendance.filter(a => a.status === 'HALF_DAY').length,
    };

    return (
        <div className="attendance-overview">
            <div className="page-header">
                <h1 className="page-title">Attendance Overview</h1>
                <p className="page-subtitle">Monitor daily attendance for all employees</p>
            </div>

            {/* Stats */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon primary">👥</div>
                    <div className="stat-content">
                        <div className="stat-label">Total Records</div>
                        <div className="stat-value">{stats.total}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon success">✅</div>
                    <div className="stat-content">
                        <div className="stat-label">Present</div>
                        <div className="stat-value">{stats.present}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon warning">⚠️</div>
                    <div className="stat-content">
                        <div className="stat-label">Absent</div>
                        <div className="stat-value">{stats.absent}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon secondary">✈️</div>
                    <div className="stat-content">
                        <div className="stat-label">On Leave</div>
                        <div className="stat-value">{stats.leave}</div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="content-card">
                <div className="content-card-header">
                    <h4 className="content-card-title">Attendance Records</h4>
                    <div className="flex gap-md">
                        <input
                            type="date"
                            className="form-input"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            style={{ width: 'auto' }}
                        />
                        <select
                            className="form-select"
                            value={filterDepartment}
                            onChange={(e) => setFilterDepartment(e.target.value)}
                            style={{ width: 'auto' }}
                        >
                            <option value="">All Departments</option>
                            {departments.map(d => (
                                <option key={d.value} value={d.value}>{d.label}</option>
                            ))}
                        </select>
                        <select
                            className="form-select"
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            style={{ width: 'auto' }}
                        >
                            <option value="">All Status</option>
                            <option value="PRESENT">Present</option>
                            <option value="ABSENT">Absent</option>
                            <option value="HALF_DAY">Half Day</option>
                            <option value="LEAVE">On Leave</option>
                        </select>
                    </div>
                </div>
                <div className="content-card-body">
                    {loading ? (
                        <div className="flex items-center justify-center" style={{ padding: '2rem' }}>
                            <div className="spinner"></div>
                        </div>
                    ) : attendance.length === 0 ? (
                        <p className="text-center text-muted">No attendance records for this date</p>
                    ) : (
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Employee</th>
                                        <th>Department</th>
                                        <th>Check In</th>
                                        <th>Check Out</th>
                                        <th>Hours</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {attendance.map((record) => (
                                        <tr key={record.id}>
                                            <td>
                                                <div className="flex items-center gap-sm">
                                                    <div className="avatar avatar-sm">
                                                        {record.employee_name?.[0] || 'E'}
                                                    </div>
                                                    <div>
                                                        <div style={{ fontWeight: 500 }}>{record.employee_name}</div>
                                                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                            {record.employee_id}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>{record.department || '-'}</td>
                                            <td>{record.check_in || '-'}</td>
                                            <td>{record.check_out || '-'}</td>
                                            <td>{record.hours_worked || 0}h</td>
                                            <td>{getStatusBadge(record.status)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AttendanceOverview;
