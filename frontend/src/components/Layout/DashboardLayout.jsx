import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { attendanceAPI, employeeAPI, companyAPI } from '../../services/api';
import toast from 'react-hot-toast';
import './DashboardLayout.css';

const DashboardLayout = ({ children }) => {
    const { user, logout, isHR, isAdmin } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [attendance, setAttendance] = useState(null);
    const [elapsedTime, setElapsedTime] = useState('00:00:00');
    const [loading, setLoading] = useState(false);
    const [showEarlyCheckoutWarning, setShowEarlyCheckoutWarning] = useState(false);
    const [warningData, setWarningData] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [company, setCompany] = useState(null);

    useEffect(() => {
        loadTodayAttendance();
        loadUserProfile();
        loadCompanyInfo();
    }, []);

    const loadUserProfile = async () => {
        try {
            const response = await employeeAPI.getMyProfile();
            setUserProfile(response.data);
        } catch (error) {
            console.error('Error loading profile:', error);
        }
    };

    const loadCompanyInfo = async () => {
        try {
            const response = await companyAPI.getMyCompany();
            console.log('Company data:', response.data);
            setCompany(response.data);
        } catch (error) {
            console.error('Error loading company:', error);
        }
    };

    // Construct full logo URL (backend may return relative path)
    const getLogoUrl = () => {
        if (!company?.logo) return null;
        // If logo starts with http, it's already a full URL
        if (company.logo.startsWith('http')) return company.logo;
        // Otherwise, prepend the backend base URL
        return `http://localhost:8001${company.logo}`;
    };

    useEffect(() => {
        let interval;
        if (attendance?.check_in && !attendance?.check_out) {
            // Calculate immediately on mount/update
            const elapsed = calculateElapsedTime(attendance.check_in, attendance.date);
            setElapsedTime(elapsed);

            // Then update every second
            interval = setInterval(() => {
                const elapsed = calculateElapsedTime(attendance.check_in, attendance.date);
                setElapsedTime(elapsed);
            }, 1000);
        } else {
            setElapsedTime('00:00:00');
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [attendance?.check_in, attendance?.check_out]);

    const loadTodayAttendance = async () => {
        try {
            const response = await attendanceAPI.getToday();
            setAttendance(response.data);
        } catch (error) {
            console.error('Error loading attendance:', error);
        }
    };

    const calculateElapsedTime = (checkInTime, checkInDate) => {
        if (!checkInTime) return '00:00:00';

        const now = new Date();
        const [hours, minutes, seconds] = checkInTime.split(':').map(Number);

        // Create check-in datetime using the actual date from the attendance record
        let checkIn;
        if (checkInDate) {
            // Parse the date from the attendance record (format: YYYY-MM-DD)
            checkIn = new Date(checkInDate + 'T' + checkInTime);
        } else {
            // Fallback to today if date is not provided
            checkIn = new Date();
            checkIn.setHours(hours, minutes, seconds || 0, 0);
        }

        const diff = Math.max(0, now - checkIn);
        const hrs = Math.floor(diff / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        const secs = Math.floor((diff % 60000) / 1000);

        return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    const handleCheckIn = async () => {
        if (loading) return;
        setLoading(true);
        try {
            await attendanceAPI.checkIn({});
            toast.success('Checked in successfully!');
            loadTodayAttendance();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to check in');
        } finally {
            setLoading(false);
        }
    };

    const handleCheckOut = async (force = false) => {
        if (loading) return;
        setLoading(true);
        try {
            const response = await attendanceAPI.checkOut({ force_checkout: force });

            // Check if warning response
            if (response.data.warning && !force) {
                setWarningData(response.data);
                setShowEarlyCheckoutWarning(true);
                setLoading(false);
                return;
            }

            toast.success('Checked out successfully!');
            setShowEarlyCheckoutWarning(false);
            setWarningData(null);
            loadTodayAttendance();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to check out');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const employeeNavItems = [
        { path: '/dashboard', label: 'Dashboard', icon: '📊' },
        { path: '/team', label: 'Team', icon: '👥' },
        { path: '/profile', label: 'My Profile', icon: '👤' },
        { path: '/attendance', label: 'Attendance', icon: '⏰' },
        { path: '/leave', label: 'Leave', icon: '🏖️' },
        { path: '/payroll', label: 'Payroll', icon: '💰' },
    ];

    const adminNavItems = [
        { path: '/admin', label: 'Dashboard', icon: '📊' },
        { path: '/admin/employees', label: 'Employees', icon: '👥' },
        { path: '/admin/attendance', label: 'Attendance', icon: '⏰' },
        { path: '/admin/leave', label: 'Leave Approvals', icon: '✅' },
        { path: '/admin/payroll', label: 'Payroll', icon: '💰' },
    ];

    // HR needs access to their own leave requests
    const hrNavItems = [
        { path: '/admin', label: 'Dashboard', icon: '📊' },
        { path: '/admin/employees', label: 'Employees', icon: '👥' },
        { path: '/admin/attendance', label: 'Attendance', icon: '⏰' },
        { path: '/leave', label: 'My Leave', icon: '🏖️' },
        { path: '/admin/leave', label: 'Leave Approvals', icon: '✅' },
        { path: '/admin/payroll', label: 'Payroll', icon: '💰' },
    ];

    // Only Admin can see Policy
    if (isAdmin && isAdmin()) {
        adminNavItems.push({ path: '/admin/policy', label: 'Leave Policy', icon: '⚖️' });
    }

    const navItems = isAdmin() ? adminNavItems : (isHR() ? hrNavItems : employeeNavItems);

    const getInitials = () => {
        if (user?.employee_id) {
            return user.employee_id.substring(0, 2).toUpperCase();
        }
        return 'U';
    };

    return (
        <div className="dashboard-layout">
            {/* Sidebar */}
            <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
                <div className="sidebar-header">
                    <div className="logo">
                        {getLogoUrl() ? (
                            <img
                                src={getLogoUrl()}
                                alt={company?.name || 'Company Logo'}
                                className="company-logo-img"
                            />
                        ) : (
                            <>
                                <span className="logo-icon">🌊</span>
                                <span className="logo-text">{company?.name || 'Dayflow'}</span>
                            </>
                        )}
                    </div>
                    <button
                        className="sidebar-toggle"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                    >
                        {sidebarOpen ? '◀' : '▶'}
                    </button>
                </div>

                <nav className="sidebar-nav">
                    {navItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
                        >
                            <span className="nav-icon">{item.icon}</span>
                            <span className="nav-label">{item.label}</span>
                        </Link>
                    ))}
                </nav>

                {/* Attendance Section - For all users */}
                <div className="attendance-section">
                    {sidebarOpen ? (
                        <>
                            <div className="attendance-header">
                                <span className="attendance-title" style={{ fontSize: '0.875rem' }}>⏰ Attendance</span>
                            </div>

                            {attendance?.check_in && !attendance?.check_out && (
                                <div className="elapsed-time" style={{ padding: '0.5rem', fontSize: '0.75rem' }}>
                                    <span className="time-label" style={{ fontSize: '0.7rem' }}>Elapsed</span>
                                    <span className="time-display" style={{ fontSize: '0.875rem', fontWeight: '600' }}>{elapsedTime}</span>
                                </div>
                            )}

                            <div className="attendance-actions">
                                {!attendance?.check_in ? (
                                    <button
                                        className="btn btn-success btn-sm w-full"
                                        onClick={handleCheckIn}
                                        disabled={loading}
                                        style={{ fontSize: '0.75rem', padding: '0.5rem' }}
                                    >
                                        {loading ? '⏳' : '✓ Check In'}
                                    </button>
                                ) : !attendance?.check_out ? (
                                    <button
                                        className="btn btn-danger btn-sm w-full"
                                        onClick={() => handleCheckOut(false)}
                                        disabled={loading}
                                        style={{ fontSize: '0.75rem', padding: '0.5rem' }}
                                    >
                                        {loading ? '⏳' : '⏹ Check Out'}
                                    </button>
                                ) : (
                                    <div className="attendance-complete" style={{ padding: '0.5rem' }}>
                                        <span className="complete-icon" style={{ fontSize: '1rem' }}>✅</span>
                                        <span className="complete-text" style={{ fontSize: '0.7rem' }}>Done</span>
                                        <span className="hours-text" style={{ fontSize: '0.75rem' }}>{attendance.hours_worked}h</span>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="attendance-indicator" style={{
                            display: 'flex',
                            justifyContent: 'center',
                            padding: '0.75rem',
                            cursor: 'pointer'
                        }} onClick={() => setSidebarOpen(true)} title={attendance?.check_in ? (attendance?.check_out ? 'Completed' : 'Checked In') : 'Not Checked In'}>
                            {!attendance?.check_in ? (
                                <div style={{
                                    width: '30px',
                                    height: '30px',
                                    borderRadius: '50%',
                                    background: '#ef4444',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1rem',
                                    animation: 'pulse 2s ease-in-out infinite'
                                }}>⏰</div>
                            ) : !attendance?.check_out ? (
                                <div style={{
                                    width: '30px',
                                    height: '30px',
                                    borderRadius: '50%',
                                    background: '#22c55e',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1rem',
                                    animation: 'pulse 2s ease-in-out infinite'
                                }}>✓</div>
                            ) : (
                                <div style={{
                                    width: '30px',
                                    height: '30px',
                                    borderRadius: '50%',
                                    background: '#3b82f6',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1rem'
                                }}>✅</div>
                            )}
                        </div>
                    )}
                </div>

                <div className="sidebar-footer">
                    <div className="user-info">
                        <div className="avatar avatar-md">{getInitials()}</div>
                        <div className="user-details">
                            {userProfile && (
                                <span className="user-name" style={{
                                    fontSize: '0.875rem',
                                    fontWeight: '600',
                                    color: 'var(--gray-900)',
                                    display: 'block',
                                    marginBottom: '0.125rem'
                                }}>
                                    {userProfile.first_name} {userProfile.last_name}
                                </span>
                            )}
                            <span className="user-id" style={{ fontSize: '0.75rem' }}>{user?.employee_id}</span>
                            <span className="user-role badge badge-primary" style={{ fontSize: '0.7rem', padding: '0.25rem 0.5rem' }}>
                                {isAdmin() ? 'Admin' : isHR() ? 'HR Officer' : 'Employee'}
                            </span>
                        </div>
                    </div>
                    <button className="btn btn-secondary btn-sm w-full mt-md" onClick={handleLogout}>
                        🚪 Logout
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                <div className="content-wrapper animate-fade-in">
                    {children}
                </div>
            </main>

            {/* Early Checkout Warning Modal */}
            {showEarlyCheckoutWarning && warningData && (
                <div className="modal-overlay" onClick={() => setShowEarlyCheckoutWarning(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>⚠️ Early Checkout Warning</h3>
                        </div>
                        <div className="modal-body">
                            <p className="warning-message">{warningData.message}</p>
                            <div className="warning-details">
                                <div className="detail-row">
                                    <span className="detail-label">Hours Worked:</span>
                                    <span className="detail-value">{warningData.hours_worked?.toFixed(2)}h</span>
                                </div>
                                <div className="detail-row">
                                    <span className="detail-label">Required Hours:</span>
                                    <span className="detail-value">{warningData.required_hours?.toFixed(2)}h</span>
                                </div>
                                <div className="detail-row shortage">
                                    <span className="detail-label">Shortage:</span>
                                    <span className="detail-value">{warningData.shortage?.toFixed(2)}h</span>
                                </div>
                            </div>
                            <p className="warning-note">Do you still want to check out?</p>
                        </div>
                        <div className="modal-footer">
                            <button
                                className="btn btn-secondary"
                                onClick={() => setShowEarlyCheckoutWarning(false)}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn btn-danger"
                                onClick={() => handleCheckOut(true)}
                                disabled={loading}
                            >
                                {loading ? 'Processing...' : 'Confirm Check Out'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DashboardLayout;
