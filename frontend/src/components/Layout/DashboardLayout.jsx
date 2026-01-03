import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './DashboardLayout.css';

const DashboardLayout = ({ children }) => {
    const { user, logout, isHR, isAdmin } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);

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

    // Only Admin can see Policy
    if (isAdmin && isAdmin()) {
        adminNavItems.push({ path: '/admin/policy', label: 'Leave Policy', icon: '⚖️' });
    }

    const navItems = (isHR() || isAdmin()) ? adminNavItems : employeeNavItems;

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
                        <span className="logo-icon">🌊</span>
                        <span className="logo-text">Dayflow</span>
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

                <div className="sidebar-footer">
                    <div className="user-info">
                        <div className="avatar avatar-md">{getInitials()}</div>
                        <div className="user-details">
                            <span className="user-id">{user?.employee_id}</span>
                            <span className="user-role badge badge-primary">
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
        </div>
    );
};

export default DashboardLayout;
