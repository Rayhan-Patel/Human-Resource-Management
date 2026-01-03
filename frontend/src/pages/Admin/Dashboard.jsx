import { useState, useEffect } from 'react';
import { employeeAPI, attendanceAPI, leaveAPI, payrollAPI } from '../../services/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const AdminDashboard = () => {
    const { isAdmin } = useAuth();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalEmployees: 0,
        presentToday: 0,
        pendingLeaves: 0,
        totalPayroll: 0,
    });
    const [recentAttendance, setRecentAttendance] = useState([]);
    const [pendingLeaves, setPendingLeaves] = useState([]);
    const [todayAttendance, setTodayAttendance] = useState(null);
    const [checkingIn, setCheckingIn] = useState(false);
    const [checkingOut, setCheckingOut] = useState(false);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        try {
            const [employeesRes, attendanceRes, leavesRes, myAttendanceRes] = await Promise.all([
                employeeAPI.getDirectory(),
                attendanceAPI.getOverview(),
                leaveAPI.getAllRequests({ status: 'PENDING' }),
                attendanceAPI.getToday(),
            ]);

            const employees = employeesRes.data?.results || employeesRes.data || [];
            const attendance = attendanceRes.data?.results || attendanceRes.data || [];
            const leaves = leavesRes.data?.results || leavesRes.data || [];

            setStats({
                totalEmployees: employees.length,
                presentToday: attendance.filter(a => a.status === 'PRESENT').length,
                pendingLeaves: leaves.length,
                totalPayroll: 0,
            });

            setRecentAttendance(attendance.slice(0, 5));
            setPendingLeaves(leaves.slice(0, 5));
            setTodayAttendance(myAttendanceRes.data);
        } catch (error) {
            console.error('Error loading dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCheckIn = async () => {
        setCheckingIn(true);
        try {
            const response = await attendanceAPI.checkIn({});
            setTodayAttendance(response.data.attendance);
            toast.success('Checked in successfully!');
            loadDashboardData(); // Refresh stats
        } catch (error) {
            toast.error(error.response?.data?.error || 'Check-in failed');
        } finally {
            setCheckingIn(false);
        }
    };

    const handleCheckOut = async () => {
        setCheckingOut(true);
        try {
            const response = await attendanceAPI.checkOut({});
            setTodayAttendance(response.data.attendance);
            toast.success('Checked out successfully!');
        } catch (error) {
            toast.error(error.response?.data?.error || 'Check-out failed');
        } finally {
            setCheckingOut(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center" style={{ minHeight: '400px' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="dashboard">
            {/* Page Header */}
            <div className="page-header">
                <h1 className="page-title">{isAdmin() ? 'Admin Dashboard' : 'HR Dashboard'} 📊</h1>
                <p className="page-subtitle">
                    {format(new Date(), 'EEEE, MMMM do, yyyy')} • Overview of all {isAdmin() ? 'company' : 'HR'} activities
                </p>
            </div>

            {/* HR Check-In/Check-Out Card */}
            <div className="content-card mb-lg">
                <div className="content-card-body">
                    <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                            <h3 style={{ marginBottom: '0.25rem' }}>Your Attendance</h3>
                            <p className="text-muted" style={{ marginBottom: 0 }}>
                                {todayAttendance?.check_in
                                    ? `Checked in at ${todayAttendance.check_in}`
                                    : 'You haven\'t checked in yet'}
                            </p>
                        </div>
                        <div className="flex gap-md">
                            {!todayAttendance?.check_in && (
                                <button
                                    className="btn btn-primary btn-lg"
                                    onClick={handleCheckIn}
                                    disabled={checkingIn}
                                >
                                    {checkingIn ? 'Checking In...' : '⏰ Check In'}
                                </button>
                            )}
                            {todayAttendance?.check_in && !todayAttendance?.check_out && (
                                <button
                                    className="btn btn-secondary btn-lg"
                                    onClick={handleCheckOut}
                                    disabled={checkingOut}
                                >
                                    {checkingOut ? 'Checking Out...' : '🚪 Check Out'}
                                </button>
                            )}
                            {todayAttendance?.check_out && (
                                <div className="badge badge-success" style={{ fontSize: '1rem', padding: '0.75rem 1.5rem' }}>
                                    ✅ Day Complete - {todayAttendance.hours_worked}h worked
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon primary">👥</div>
                    <div className="stat-content">
                        <div className="stat-label">Total Employees</div>
                        <div className="stat-value">{stats.totalEmployees}</div>
                        <div className="stat-change">Active employees</div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon success">✅</div>
                    <div className="stat-content">
                        <div className="stat-label">Present Today</div>
                        <div className="stat-value">{stats.presentToday}</div>
                        <div className="stat-change">Checked in</div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon warning">⏳</div>
                    <div className="stat-content">
                        <div className="stat-label">Pending Leaves</div>
                        <div className="stat-value">{stats.pendingLeaves}</div>
                        <div className="stat-change">Awaiting approval</div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon secondary">💰</div>
                    <div className="stat-content">
                        <div className="stat-label">This Month</div>
                        <div className="stat-value">{format(new Date(), 'MMM yyyy')}</div>
                        <div className="stat-change">Current period</div>
                    </div>
                </div>
            </div>

            {/* Content Grid */}
            <div className="content-grid">
                {/* Today's Attendance */}
                <div className="content-card">
                    <div className="content-card-header">
                        <h4 className="content-card-title">Today's Attendance</h4>
                        <a href="/admin/attendance" className="btn btn-sm btn-secondary">View All</a>
                    </div>
                    <div className="content-card-body">
                        {recentAttendance.length === 0 ? (
                            <p className="text-muted text-center">No attendance records for today</p>
                        ) : (
                            <div className="table-container">
                                <table className="table">
                                    <thead>
                                        <tr>
                                            <th>Employee</th>
                                            <th>Check In</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentAttendance.map((record) => (
                                            <tr key={record.id}>
                                                <td>
                                                    <div className="flex items-center gap-sm">
                                                        <div className="avatar avatar-sm">{record.employee_name?.[0] || 'E'}</div>
                                                        <div>
                                                            <div style={{ fontWeight: 500 }}>{record.employee_name}</div>
                                                            <div className="text-muted" style={{ fontSize: '0.75rem' }}>{record.employee_id}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>{record.check_in || '-'}</td>
                                                <td>
                                                    <span className={`badge badge-${record.status === 'PRESENT' ? 'success' : record.status === 'ABSENT' ? 'error' : 'warning'}`}>
                                                        {record.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>

                {/* Pending Leave Requests */}
                <div className="content-card">
                    <div className="content-card-header">
                        <h4 className="content-card-title">Pending Leave Requests</h4>
                        <a href="/admin/leave" className="btn btn-sm btn-secondary">View All</a>
                    </div>
                    <div className="content-card-body">
                        {pendingLeaves.length === 0 ? (
                            <p className="text-muted text-center">No pending leave requests</p>
                        ) : (
                            <div className="leave-list">
                                {pendingLeaves.map((leave) => (
                                    <div key={leave.id} className="leave-item">
                                        <div className="flex items-center gap-sm">
                                            <div className="avatar avatar-sm">{leave.employee_name?.[0] || 'E'}</div>
                                            <div>
                                                <div style={{ fontWeight: 500 }}>{leave.employee_name}</div>
                                                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                    {leave.leave_type} • {leave.days_count} day(s)
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div style={{ fontSize: '0.875rem' }}>
                                                {format(new Date(leave.start_date), 'MMM dd')} - {format(new Date(leave.end_date), 'MMM dd')}
                                            </div>
                                            <span className="badge badge-warning">Pending</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Quick Actions for HR */}
            <div className="content-card mt-lg">
                <div className="content-card-header">
                    <h4 className="content-card-title">Quick Actions</h4>
                </div>
                <div className="content-card-body">
                    <div className="quick-actions-grid">
                        <a href="/admin/employees" className="action-card">
                            <span className="action-icon">👥</span>
                            <h5>Employee Directory</h5>
                            <p>View and manage employees</p>
                        </a>
                        <a href="/admin/attendance" className="action-card">
                            <span className="action-icon">📊</span>
                            <h5>Attendance Overview</h5>
                            <p>Monitor daily attendance</p>
                        </a>
                        <a href="/admin/leave" className="action-card">
                            <span className="action-icon">✅</span>
                            <h5>Leave Approvals</h5>
                            <p>Approve or reject requests</p>
                        </a>
                        <a href="/admin/payroll" className="action-card">
                            <span className="action-icon">💰</span>
                            <h5>Payroll Management</h5>
                            <p>Process salaries</p>
                        </a>
                    </div>
                </div>
            </div>

            <style>{`
        .mt-lg { margin-top: var(--spacing-lg); }
        .leave-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .leave-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem;
          background: var(--gray-50);
          border-radius: var(--radius-md);
        }
        .text-right {
          text-align: right;
        }
        .quick-actions-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
        }
        .action-card {
          padding: 1.5rem;
          background: var(--gray-50);
          border-radius: var(--radius-lg);
          text-decoration: none;
          text-align: center;
          transition: all var(--transition-fast);
        }
        .action-card:hover {
          background: var(--primary-50);
          transform: translateY(-2px);
          box-shadow: var(--shadow-md);
        }
        .action-icon {
          font-size: 2rem;
          display: block;
          margin-bottom: 0.5rem;
        }
        .action-card h5 {
          margin: 0 0 0.25rem;
          color: var(--gray-800);
        }
        .action-card p {
          margin: 0;
          font-size: 0.8rem;
          color: var(--gray-500);
        }
      `}</style>
        </div>
    );
};

export default AdminDashboard;
