import { useState, useEffect } from 'react';
import { employeeAPI, attendanceAPI } from '../../services/api';
import { format } from 'date-fns';

const Team = () => {
    const [loading, setLoading] = useState(true);
    const [employees, setEmployees] = useState([]);
    const [todayAttendance, setTodayAttendance] = useState({});
    const [searchQuery, setSearchQuery] = useState('');
    const [filterDepartment, setFilterDepartment] = useState('');

    useEffect(() => {
        loadTeamData();
    }, []);

    const loadTeamData = async () => {
        try {
            const [employeesRes, attendanceRes] = await Promise.all([
                employeeAPI.getDirectory(),
                attendanceAPI.getTeamAttendance(),
            ]);

            const empList = employeesRes.data?.results || employeesRes.data || [];
            const attList = attendanceRes.data || [];

            // Create attendance lookup
            const attMap = {};
            attList.forEach(a => {
                attMap[a.employee_id] = a.status;
            });

            setEmployees(empList);
            setTodayAttendance(attMap);
        } catch (error) {
            console.error('Error loading team:', error);
            // If team attendance fails, just load employees without status
            try {
                const employeesRes = await employeeAPI.getDirectory();
                setEmployees(employeesRes.data?.results || employeesRes.data || []);
            } catch (e) {
                console.error('Error loading employees:', e);
            }
        } finally {
            setLoading(false);
        }
    };

    const getStatusIndicator = (employeeId) => {
        const status = todayAttendance[employeeId];
        switch (status) {
            case 'PRESENT':
                return <span className="status-indicator present" title="Present">🟢</span>;
            case 'LEAVE':
                return <span className="status-indicator leave" title="On Leave">✈️</span>;
            case 'ABSENT':
                return <span className="status-indicator absent" title="Absent">🟡</span>;
            case 'HALF_DAY':
                return <span className="status-indicator halfday" title="Half Day">🟠</span>;
            default:
                return <span className="status-indicator unknown" title="Not Checked In">⚪</span>;
        }
    };

    const departments = [...new Set(employees.map(e => e.department).filter(Boolean))];

    const filteredEmployees = employees.filter(emp => {
        const matchesSearch = !searchQuery ||
            emp.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            emp.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            emp.employee_id?.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesDept = !filterDepartment || emp.department === filterDepartment;

        return matchesSearch && matchesDept;
    });

    if (loading) {
        return (
            <div className="flex items-center justify-center" style={{ minHeight: '400px' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="team-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Team Members 👥</h1>
                    <p className="page-subtitle">View your colleagues and their status</p>
                </div>
            </div>

            {/* Status Legend */}
            <div className="status-legend">
                <span className="legend-item"><span className="legend-dot present"></span> Present</span>
                <span className="legend-item"><span className="legend-dot leave"></span> On Leave</span>
                <span className="legend-item"><span className="legend-dot absent"></span> Absent</span>
                <span className="legend-item"><span className="legend-dot unknown"></span> Not Checked In</span>
            </div>

            {/* Filters */}
            <div className="filters-bar">
                <input
                    type="text"
                    className="form-input"
                    placeholder="Search colleagues..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ maxWidth: '300px' }}
                />
                <select
                    className="form-select"
                    value={filterDepartment}
                    onChange={(e) => setFilterDepartment(e.target.value)}
                    style={{ maxWidth: '200px' }}
                >
                    <option value="">All Departments</option>
                    {departments.map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                    ))}
                </select>
            </div>

            {/* Team Cards Grid */}
            <div className="team-grid">
                {filteredEmployees.length === 0 ? (
                    <p className="text-center text-muted" style={{ gridColumn: '1 / -1', padding: '2rem' }}>
                        No team members found
                    </p>
                ) : (
                    filteredEmployees.map((employee) => (
                        <div key={employee.id} className="team-card">
                            <div className="card-status">
                                {getStatusIndicator(employee.employee_id)}
                            </div>
                            <div className="team-avatar">
                                {employee.profile_picture ? (
                                    <img src={employee.profile_picture} alt={employee.first_name} />
                                ) : (
                                    <span>{employee.first_name?.[0]}{employee.last_name?.[0]}</span>
                                )}
                            </div>
                            <div className="team-info">
                                <h4 className="team-name">
                                    {employee.first_name} {employee.last_name}
                                </h4>
                                <p className="team-designation">{employee.designation || 'Employee'}</p>
                                <span className="team-dept badge badge-primary">{employee.department}</span>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <style>{`
        .status-legend {
          display: flex;
          gap: 1.5rem;
          padding: 0.75rem 1rem;
          background: white;
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-sm);
          margin-bottom: var(--spacing-lg);
          flex-wrap: wrap;
        }
        .legend-item {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.875rem;
          color: var(--gray-600);
        }
        .legend-dot {
          width: 12px;
          height: 12px;
          border-radius: 50%;
        }
        .legend-dot.present { background: #22c55e; }
        .legend-dot.leave { background: #3b82f6; }
        .legend-dot.absent { background: #eab308; }
        .legend-dot.unknown { background: #d1d5db; }
        .filters-bar {
          display: flex;
          gap: 1rem;
          margin-bottom: var(--spacing-lg);
          flex-wrap: wrap;
        }
        .team-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
          gap: var(--spacing-lg);
        }
        .team-card {
          position: relative;
          background: white;
          border-radius: var(--radius-lg);
          padding: var(--spacing-lg);
          box-shadow: var(--shadow-md);
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          transition: all var(--transition-fast);
        }
        .team-card:hover {
          transform: translateY(-4px);
          box-shadow: var(--shadow-xl);
        }
        .card-status {
          position: absolute;
          top: 12px;
          right: 12px;
          font-size: 1.25rem;
        }
        .team-avatar {
          width: 72px;
          height: 72px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--primary-400), var(--primary-600));
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
          font-size: 1.25rem;
          margin-bottom: var(--spacing-md);
          overflow: hidden;
        }
        .team-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .team-name {
          margin: 0 0 0.25rem;
          color: var(--gray-900);
          font-size: 1rem;
        }
        .team-designation {
          color: var(--gray-500);
          font-size: 0.875rem;
          margin: 0 0 0.5rem;
        }
        .team-dept {
          font-size: 0.7rem;
        }
      `}</style>
        </div>
    );
};

export default Team;
