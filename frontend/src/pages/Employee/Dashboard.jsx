import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { attendanceAPI, leaveAPI, employeeAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { formatToIST } from '../../utils/dateUtils';

const EmployeeDashboard = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [todayAttendance, setTodayAttendance] = useState(null);
    const [attendanceSummary, setAttendanceSummary] = useState(null);
    const [leaveBalance, setLeaveBalance] = useState(null);
    const [profile, setProfile] = useState(null);
    const [checkingIn, setCheckingIn] = useState(false);
    const [checkingOut, setCheckingOut] = useState(false);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        try {
            const [attendanceRes, summaryRes, leaveRes, profileRes] = await Promise.all([
                attendanceAPI.getToday(),
                attendanceAPI.getSummary(),
                leaveAPI.getMyBalance(),
                employeeAPI.getMyProfile(),
            ]);

            setTodayAttendance(attendanceRes.data);
            setAttendanceSummary(summaryRes.data);
            setLeaveBalance(leaveRes.data);
            setProfile(profileRes.data);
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

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good Morning';
        if (hour < 17) return 'Good Afternoon';
        return 'Good Evening';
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
                <h1 className="page-title">
                    {getGreeting()}, {profile?.first_name || user?.employee_id}! 👋
                </h1>
                <p className="page-subtitle">
                    {format(new Date(), 'EEEE, MMMM do, yyyy')}
                </p>
            </div>

            {/* Quick Actions - Check In/Out */}
            <div className="content-card mb-lg">
                <div className="content-card-body">
                    <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                            <h3 style={{ marginBottom: '0.25rem' }}>Today's Attendance</h3>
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
                    <div className="stat-icon primary">📅</div>
                    <div className="stat-content">
                        <div className="stat-label">Present Days</div>
                        <div className="stat-value">{attendanceSummary?.present_days || 0}</div>
                        <div className="stat-change">This month</div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon success">⏱️</div>
                    <div className="stat-content">
                        <div className="stat-label">Hours Worked</div>
                        <div className="stat-value">{attendanceSummary?.total_hours || 0}h</div>
                        <div className="stat-change">This month</div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon warning">🏖️</div>
                    <div className="stat-content">
                        <div className="stat-label">Leave Balance</div>
                        <div className="stat-value">{leaveBalance?.paid_leave_remaining || 0}</div>
                        <div className="stat-change">Paid leaves remaining</div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon secondary">🏥</div>
                    <div className="stat-content">
                        <div className="stat-label">Sick Leave</div>
                        <div className="stat-value">{leaveBalance?.sick_leave_remaining || 0}</div>
                        <div className="stat-change">Days remaining</div>
                    </div>
                </div>
            </div>

            {/* Content Grid */}
            <div className="content-grid">
                {/* Profile Summary */}
                <div className="content-card">
                    <div className="content-card-header">
                        <h4 className="content-card-title">Profile Summary</h4>
                    </div>
                    <div className="content-card-body">
                        <div className="flex gap-md items-center mb-md">
                            <div className="avatar avatar-xl">
                                {profile?.profile_picture ? (
                                    <img src={profile.profile_picture} alt="Profile" />
                                ) : (
                                    profile?.first_name?.[0] || user?.employee_id?.[0] || 'U'
                                )}
                            </div>
                            <div>
                                <h4 style={{ marginBottom: '0.25rem' }}>
                                    {profile?.first_name} {profile?.last_name}
                                </h4>
                                <p className="text-muted" style={{ marginBottom: '0.25rem' }}>
                                    {profile?.designation || 'Employee'}
                                </p>
                                <span className="badge badge-primary">{profile?.department || 'N/A'}</span>
                            </div>
                        </div>
                        <div className="profile-details">
                            <div className="detail-row">
                                <span className="detail-label">Employee ID</span>
                                <span className="detail-value">{user?.employee_id}</span>
                            </div>
                            <div className="detail-row">
                                <span className="detail-label">Email</span>
                                <span className="detail-value">{user?.email}</span>
                            </div>
                            <div className="detail-row">
                                <span className="detail-label">Phone</span>
                                <span className="detail-value">{profile?.phone || 'Not set'}</span>
                            </div>
                            <div className="detail-row">
                                <span className="detail-label">Joining Date</span>
                                <span className="detail-value">
                                    {profile?.joining_date
                                        ? format(new Date(profile.joining_date), 'MMM dd, yyyy')
                                        : 'Not set'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Links */}
                <div className="content-card">
                    <div className="content-card-header">
                        <h4 className="content-card-title">Quick Actions</h4>
                    </div>
                    <div className="content-card-body">
                        <div className="quick-links">
                            <a href="/attendance" className="quick-link">
                                <span className="quick-link-icon">📊</span>
                                <div>
                                    <h5>View Attendance</h5>
                                    <p>Check your attendance history</p>
                                </div>
                            </a>
                            <a href="/leave" className="quick-link">
                                <span className="quick-link-icon">📝</span>
                                <div>
                                    <h5>Apply for Leave</h5>
                                    <p>Submit a new leave request</p>
                                </div>
                            </a>
                            <a href="/payroll" className="quick-link">
                                <span className="quick-link-icon">💵</span>
                                <div>
                                    <h5>View Payroll</h5>
                                    <p>Check your salary details</p>
                                </div>
                            </a>
                            <a href="/profile" className="quick-link">
                                <span className="quick-link-icon">⚙️</span>
                                <div>
                                    <h5>Update Profile</h5>
                                    <p>Edit your personal info</p>
                                </div>
                            </a>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
        .profile-details {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .detail-row {
          display: flex;
          justify-content: space-between;
          padding: 0.5rem 0;
          border-bottom: 1px solid var(--gray-100);
        }
        .detail-row:last-child {
          border-bottom: none;
        }
        .detail-label {
          color: var(--gray-500);
          font-size: 0.875rem;
        }
        .detail-value {
          font-weight: 500;
          color: var(--gray-800);
        }
        .quick-links {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .quick-link {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem;
          background: var(--gray-50);
          border-radius: var(--radius-md);
          text-decoration: none;
          transition: all var(--transition-fast);
        }
        .quick-link:hover {
          background: var(--primary-50);
          transform: translateX(4px);
        }
        .quick-link-icon {
          font-size: 1.5rem;
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-sm);
        }
        .quick-link h5 {
          margin: 0 0 0.25rem;
          color: var(--gray-800);
        }
        .quick-link p {
          margin: 0;
          font-size: 0.8rem;
          color: var(--gray-500);
        }
        .mb-lg { margin-bottom: var(--spacing-lg); }
      `}</style>
        </div>
    );
};

export default EmployeeDashboard;
