import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { employeeAPI, attendanceAPI, authAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';

const EmployeeDirectory = () => {
    const [loading, setLoading] = useState(true);
    const [employees, setEmployees] = useState([]);
    const [todayAttendance, setTodayAttendance] = useState({});
    const [searchQuery, setSearchQuery] = useState('');
    const [filterDepartment, setFilterDepartment] = useState('');
    const [departments, setDepartments] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [employeesRes, attendanceRes, deptRes] = await Promise.all([
                employeeAPI.getDirectory(),
                attendanceAPI.getOverview({ date: format(new Date(), 'yyyy-MM-dd') }),
                employeeAPI.getDepartments(),
            ]);

            const empList = employeesRes.data?.results || employeesRes.data || [];
            const attList = attendanceRes.data?.results || attendanceRes.data || [];

            // Create attendance lookup
            const attMap = {};
            attList.forEach(a => {
                attMap[a.employee_id] = a.status;
            });

            setEmployees(empList);
            setTodayAttendance(attMap);
            setDepartments(deptRes.data || []);
        } catch (error) {
            console.error('Error loading employees:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusIndicator = (employeeId) => {
        const status = todayAttendance[employeeId];
        switch (status) {
            case 'PRESENT':
                return <span className="status-dot present" title="Present">🟢</span>;
            case 'LEAVE':
                return <span className="status-dot leave" title="On Leave">✈️</span>;
            case 'ABSENT':
                return <span className="status-dot absent" title="Absent">🟡</span>;
            case 'HALF_DAY':
                return <span className="status-dot halfday" title="Half Day">🟠</span>;
            default:
                return <span className="status-dot unknown" title="Not Checked In">⚪</span>;
        }
    };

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
        <div className="employee-directory">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Employee Directory</h1>
                    <p className="page-subtitle">Manage and view all employees</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                    + Add Employee
                </button>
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
                    placeholder="Search employees..."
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
                        <option key={dept.value} value={dept.value}>{dept.label}</option>
                    ))}
                </select>
            </div>

            {/* Employee Cards Grid */}
            <div className="employee-grid">
                {filteredEmployees.length === 0 ? (
                    <p className="text-center text-muted" style={{ gridColumn: '1 / -1', padding: '2rem' }}>
                        No employees found
                    </p>
                ) : (
                    filteredEmployees.map((employee) => (
                        <Link
                            key={employee.id}
                            to={`/admin/employees/${employee.id}`}
                            className="employee-card"
                        >
                            <div className="card-status">
                                {getStatusIndicator(employee.employee_id)}
                            </div>
                            <div className="employee-avatar">
                                {employee.profile_picture ? (
                                    <img src={employee.profile_picture} alt={employee.first_name} />
                                ) : (
                                    <span>{employee.first_name?.[0]}{employee.last_name?.[0]}</span>
                                )}
                            </div>
                            <div className="employee-info">
                                <h4 className="employee-name">
                                    {employee.first_name} {employee.last_name}
                                </h4>
                                <p className="employee-designation">{employee.designation || 'Employee'}</p>
                                <span className="employee-id">{employee.employee_id}</span>
                                <span className="employee-dept badge badge-primary">{employee.department}</span>
                            </div>
                        </Link>
                    ))
                )}
            </div>

            {/* Add Employee Modal */}
            {showAddModal && (
                <AddEmployeeModal onClose={() => setShowAddModal(false)} onSuccess={loadData} />
            )}

            <style>{`
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 1rem;
        }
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
        .employee-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: var(--spacing-lg);
        }
        .employee-card {
          position: relative;
          background: white;
          border-radius: var(--radius-lg);
          padding: var(--spacing-lg);
          box-shadow: var(--shadow-md);
          text-decoration: none;
          transition: all var(--transition-fast);
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }
        .employee-card:hover {
          transform: translateY(-4px);
          box-shadow: var(--shadow-xl);
        }
        .card-status {
          position: absolute;
          top: 12px;
          right: 12px;
          font-size: 1.25rem;
        }
        .employee-avatar {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--primary-400), var(--primary-600));
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
          font-size: 1.5rem;
          margin-bottom: var(--spacing-md);
          overflow: hidden;
        }
        .employee-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .employee-name {
          margin: 0 0 0.25rem;
          color: var(--gray-900);
          font-size: 1.1rem;
        }
        .employee-designation {
          color: var(--gray-500);
          font-size: 0.875rem;
          margin: 0 0 0.5rem;
        }
        .employee-id {
          display: block;
          font-size: 0.75rem;
          color: var(--gray-400);
          font-family: monospace;
          margin-bottom: 0.5rem;
        }
        .employee-dept {
          font-size: 0.7rem;
        }
      `}</style>
        </div>
    );
};

// Add Employee Modal Component
const AddEmployeeModal = ({ onClose, onSuccess }) => {
    const { isAdmin } = useAuth(); // Get isAdmin helper
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        email: '',
        role: 'EMPLOYEE', // Default role
        department: '',
        designation: '',
        joining_date: format(new Date(), 'yyyy-MM-dd'),
        basic_salary: '',
    });
    const [generatedId, setGeneratedId] = useState(null);
    const [tempPassword, setTempPassword] = useState(null);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            // Call the actual backend API to create employee
            const response = await authAPI.createEmployee(formData);
            setGeneratedId(response.data.employee_id);
            setTempPassword(response.data.temp_password);
        } catch (error) {
            console.error('Error creating employee:', error);
            alert(error.response?.data?.error || 'Failed to create employee');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal">
                <div className="modal-header">
                    <h3>Add New Employee</h3>
                    <button className="modal-close" onClick={onClose}>×</button>
                </div>

                {generatedId ? (
                    <div className="modal-body">
                        <div className="success-message">
                            <div className="success-icon">✅</div>
                            <h4>{formData.role === 'HR' ? 'HR Officer' : 'Employee'} Created Successfully!</h4>
                            <p>Share these credentials with the user:</p>

                            <div className="credentials-box">
                                <div className="credential">
                                    <span className="label">Login ID:</span>
                                    <span className="value">{generatedId}</span>
                                </div>
                                <div className="credential">
                                    <span className="label">Temporary Password:</span>
                                    <span className="value">{tempPassword}</span>
                                </div>
                            </div>

                            <p className="note">⚠️ The user must change their password on first login.</p>

                            <button className="btn btn-primary" onClick={() => { onSuccess(); onClose(); }}>
                                Done
                            </button>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <div className="modal-body">
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">First Name *</label>
                                    <input
                                        type="text"
                                        name="first_name"
                                        className="form-input"
                                        value={formData.first_name}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Last Name *</label>
                                    <input
                                        type="text"
                                        name="last_name"
                                        className="form-input"
                                        value={formData.last_name}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Email *</label>
                                <input
                                    type="email"
                                    name="email"
                                    className="form-input"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            {/* Role Selection - Only for Admin */}
                            {isAdmin && isAdmin() && (
                                <div className="form-group">
                                    <label className="form-label">Role</label>
                                    <select
                                        name="role"
                                        className="form-select"
                                        value={formData.role}
                                        onChange={handleChange}
                                        style={{ borderColor: 'var(--primary-300)', background: 'var(--primary-50)' }}
                                    >
                                        <option value="EMPLOYEE">Employee</option>
                                        <option value="HR">HR Officer</option>
                                    </select>
                                    <small className="text-gray-500">
                                        {formData.role === 'HR'
                                            ? 'Can manage employees, view payroll, and approve leaves.'
                                            : 'Regular employee access.'}
                                    </small>
                                </div>
                            )}

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Department *</label>
                                    <select
                                        name="department"
                                        className="form-select"
                                        value={formData.department}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Select</option>
                                        <option value="ENGINEERING">Engineering</option>
                                        <option value="HR">Human Resources</option>
                                        <option value="MARKETING">Marketing</option>
                                        <option value="SALES">Sales</option>
                                        <option value="FINANCE">Finance</option>
                                        <option value="IT">IT</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Designation</label>
                                    <input
                                        type="text"
                                        name="designation"
                                        className="form-input"
                                        value={formData.designation}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Joining Date *</label>
                                    <input
                                        type="date"
                                        name="joining_date"
                                        className="form-input"
                                        value={formData.joining_date}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Basic Salary (₹)</label>
                                    <input
                                        type="number"
                                        name="basic_salary"
                                        className="form-input"
                                        value={formData.basic_salary}
                                        onChange={handleChange}
                                        placeholder="e.g., 50000"
                                    />
                                </div>
                            </div>

                            <p className="form-note">
                                💡 Employee ID and temporary password will be auto-generated
                            </p>
                        </div>

                        <div className="modal-footer">
                            <button type="button" className="btn btn-secondary" onClick={onClose}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary" disabled={loading}>
                                {loading ? 'Creating...' : `Create ${formData.role === 'HR' ? 'HR' : 'Employee'}`}
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <style>{`
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 1rem;
        }
        .modal {
          background: white;
          border-radius: var(--radius-lg);
          width: 100%;
          max-width: 500px;
          max-height: 90vh;
          overflow: auto;
          box-shadow: var(--shadow-xl);
        }
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-lg);
          border-bottom: 1px solid var(--gray-200);
        }
        .modal-header h3 {
          margin: 0;
        }
        .modal-close {
          background: none;
          border: none;
          font-size: 1.5rem;
          cursor: pointer;
          color: var(--gray-500);
        }
        .modal-body {
          padding: var(--spacing-lg);
        }
        .modal-footer {
          padding: var(--spacing-lg);
          border-top: 1px solid var(--gray-200);
          display: flex;
          justify-content: flex-end;
          gap: 0.75rem;
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }
        .form-note {
          font-size: 0.875rem;
          color: var(--gray-500);
          margin-top: 1rem;
        }
        .success-message {
          text-align: center;
        }
        .success-icon {
          font-size: 3rem;
          margin-bottom: 1rem;
        }
        .credentials-box {
          background: var(--gray-100);
          border-radius: var(--radius-md);
          padding: 1rem;
          margin: 1rem 0;
        }
        .credential {
          display: flex;
          justify-content: space-between;
          padding: 0.5rem 0;
        }
        .credential .label {
          color: var(--gray-600);
        }
        .credential .value {
          font-family: monospace;
          font-weight: 600;
          color: var(--gray-900);
        }
        .note {
          font-size: 0.875rem;
          color: var(--warning-600);
          margin: 1rem 0;
        }
      `}</style>
        </div>
    );
};

export default EmployeeDirectory;
