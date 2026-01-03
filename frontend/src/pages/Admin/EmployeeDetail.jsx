import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { employeeAPI, payrollAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const EmployeeDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAdmin } = useAuth();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [profile, setProfile] = useState(null);
    const [payroll, setPayroll] = useState(null);
    const [editMode, setEditMode] = useState(false);
    const [activeTab, setActiveTab] = useState('profile');

    // Separate form data
    const [profileFormData, setProfileFormData] = useState({});
    const [payrollFormData, setPayrollFormData] = useState({});

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        try {
            const profileRes = await employeeAPI.getProfile(id);
            setProfile(profileRes.data);
            setProfileFormData(profileRes.data);

            // Try to load payroll
            try {
                const payrollRes = await payrollAPI.getPayrollByUser(profileRes.data.user_id || id);
                setPayroll(payrollRes.data);
                setPayrollFormData(payrollRes.data);
            } catch (e) {
                // Payroll not set up yet
            }
        } catch (error) {
            toast.error('Failed to load employee data');
            navigate('/admin/employees');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (activeTab === 'profile') {
            setProfileFormData(prev => ({ ...prev, [name]: value }));
        } else {
            const numValue = parseFloat(value) || 0;

            // If basic_salary changes, auto-calculate related components
            if (name === 'basic_salary') {
                setPayrollFormData(prev => ({
                    ...prev,
                    basic_salary: numValue,
                    hra: Math.round(numValue * 0.4),  // HRA = 40% of basic
                    provident_fund: Math.round(numValue * 0.12),  // PF = 12% of basic
                    // Keep transport, medical, other as is or reset
                    transport_allowance: prev.transport_allowance || 0,
                    medical_allowance: prev.medical_allowance || 0,
                    other_allowances: prev.other_allowances || 0,
                }));
            } else {
                setPayrollFormData(prev => ({ ...prev, [name]: numValue }));
            }
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            if (activeTab === 'profile') {
                await employeeAPI.updateProfile(id, profileFormData);
                toast.success('Profile updated successfully');
            } else {
                // Update Payroll
                if (payroll?.id) {
                    await payrollAPI.updatePayroll(payroll.id, payrollFormData);
                }
                toast.success('Payroll updated successfully');
            }
            await loadData();
            setEditMode(false);
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Failed to update');
        } finally {
            setSaving(false);
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
        }).format(amount || 0);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center" style={{ minHeight: '400px' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    const canEdit = activeTab === 'profile' || (activeTab === 'salary' && isAdmin && isAdmin());

    return (
        <div className="employee-detail">
            <div className="page-header">
                <div>
                    <button className="btn btn-secondary btn-sm mb-md" onClick={() => navigate('/admin/employees')}>
                        ← Back to Directory
                    </button>
                    <h1 className="page-title">{profile?.first_name} {profile?.last_name}</h1>
                    <p className="page-subtitle">{profile?.employee_id}</p>
                </div>
                {canEdit && (
                    !editMode ? (
                        <button className="btn btn-primary" onClick={() => setEditMode(true)}>
                            ✏️ Edit {activeTab === 'profile' ? 'Profile' : 'Salary'}
                        </button>
                    ) : (
                        <div className="flex gap-md">
                            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                                {saving ? 'Saving...' : '💾 Save'}
                            </button>
                            <button className="btn btn-secondary" onClick={() => {
                                setEditMode(false);
                                setProfileFormData(profile);
                                setPayrollFormData(payroll);
                            }}>
                                Cancel
                            </button>
                        </div>
                    )
                )}
            </div>

            {/* Tabs */}
            <div className="tabs">
                <button
                    className={`tab ${activeTab === 'profile' ? 'active' : ''}`}
                    onClick={() => { setActiveTab('profile'); setEditMode(false); }}
                >
                    Profile
                </button>
                <button
                    className={`tab ${activeTab === 'salary' ? 'active' : ''}`}
                    onClick={() => { setActiveTab('salary'); setEditMode(false); }}
                >
                    Salary Structure
                </button>
            </div>

            {/* Profile Tab */}
            {activeTab === 'profile' && (
                <div className="tab-content">
                    <div className="content-grid">
                        <div className="content-card">
                            <div className="content-card-header">
                                <h4 className="content-card-title">Personal Information</h4>
                            </div>
                            <div className="content-card-body">
                                <div className="info-grid">
                                    <div className="form-group">
                                        <label className="form-label">First Name</label>
                                        {editMode ? (
                                            <input
                                                type="text"
                                                name="first_name"
                                                className="form-input"
                                                value={profileFormData.first_name || ''}
                                                onChange={handleChange}
                                            />
                                        ) : (
                                            <span className="info-value">{profile?.first_name || '-'}</span>
                                        )}
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Last Name</label>
                                        {editMode ? (
                                            <input
                                                type="text"
                                                name="last_name"
                                                className="form-input"
                                                value={profileFormData.last_name || ''}
                                                onChange={handleChange}
                                            />
                                        ) : (
                                            <span className="info-value">{profile?.last_name || '-'}</span>
                                        )}
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Email</label>
                                        <span className="info-value">{profile?.email || '-'}</span>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Phone</label>
                                        {editMode ? (
                                            <input
                                                type="text"
                                                name="phone"
                                                className="form-input"
                                                value={profileFormData.phone || ''}
                                                onChange={handleChange}
                                            />
                                        ) : (
                                            <span className="info-value">{profile?.phone || '-'}</span>
                                        )}
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Date of Birth</label>
                                        {editMode ? (
                                            <input
                                                type="date"
                                                name="date_of_birth"
                                                className="form-input"
                                                value={profileFormData.date_of_birth || ''}
                                                onChange={handleChange}
                                            />
                                        ) : (
                                            <span className="info-value">
                                                {profile?.date_of_birth ? format(new Date(profile.date_of_birth), 'MMM dd, yyyy') : '-'}
                                            </span>
                                        )}
                                    </div>
                                    <div className="form-group full-width">
                                        <label className="form-label">Address</label>
                                        {editMode ? (
                                            <textarea
                                                name="address"
                                                className="form-textarea"
                                                value={profileFormData.address || ''}
                                                onChange={handleChange}
                                                rows={3}
                                            />
                                        ) : (
                                            <span className="info-value">{profile?.address || '-'}</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="content-card">
                            <div className="content-card-header">
                                <h4 className="content-card-title">Job Information</h4>
                            </div>
                            <div className="content-card-body">
                                <div className="info-grid">
                                    <div className="form-group">
                                        <label className="form-label">Employee ID</label>
                                        <span className="info-value" style={{ fontFamily: 'monospace' }}>{profile?.employee_id}</span>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Role</label>
                                        <span className="info-value">{profile?.role === 'HR' ? 'HR Officer' : 'Employee'}</span>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Department</label>
                                        {editMode ? (
                                            <select
                                                name="department"
                                                className="form-select"
                                                value={profileFormData.department || ''}
                                                onChange={handleChange}
                                            >
                                                <option value="ENGINEERING">Engineering</option>
                                                <option value="HR">Human Resources</option>
                                                <option value="MARKETING">Marketing</option>
                                                <option value="SALES">Sales</option>
                                                <option value="FINANCE">Finance</option>
                                                <option value="IT">IT</option>
                                            </select>
                                        ) : (
                                            <span className="info-value">{profile?.department || '-'}</span>
                                        )}
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Designation</label>
                                        {editMode ? (
                                            <input
                                                type="text"
                                                name="designation"
                                                className="form-input"
                                                value={profileFormData.designation || ''}
                                                onChange={handleChange}
                                            />
                                        ) : (
                                            <span className="info-value">{profile?.designation || '-'}</span>
                                        )}
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Joining Date</label>
                                        {editMode ? (
                                            <input
                                                type="date"
                                                name="joining_date"
                                                className="form-input"
                                                value={profileFormData.joining_date || ''}
                                                onChange={handleChange}
                                            />
                                        ) : (
                                            <span className="info-value">
                                                {profile?.joining_date ? format(new Date(profile.joining_date), 'MMM dd, yyyy') : '-'}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Salary Tab */}
            {activeTab === 'salary' && (
                <div className="tab-content">
                    <div className="content-card">
                        <div className="content-card-header">
                            <h4 className="content-card-title">Salary Structure</h4>
                        </div>
                        <div className="content-card-body">
                            {payroll ? (
                                <>
                                    <div className="salary-grid">
                                        <div className="salary-section">
                                            <h5>Earnings</h5>
                                            {editMode ? (
                                                <div className="form-group mb-4">
                                                    <label className="label">Basic Salary</label>
                                                    <input
                                                        type="number"
                                                        name="basic_salary"
                                                        className="input input-bordered w-full"
                                                        value={payrollFormData.basic_salary}
                                                        onChange={handleChange}
                                                    />
                                                    <small className="text-gray-500">Other components like HRA (50%), PF (12%) are calculated automatically based on Basic Salary.</small>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="salary-item">
                                                        <span>Basic Salary (50%)</span>
                                                        <span>{formatCurrency(payroll.basic_salary)}</span>
                                                    </div>
                                                    <div className="salary-item">
                                                        <span>HRA (50% of Basic)</span>
                                                        <span>{formatCurrency(payroll.hra)}</span>
                                                    </div>
                                                    <div className="salary-item">
                                                        <span>Transport Allowance</span>
                                                        <span>{formatCurrency(payroll.transport_allowance)}</span>
                                                    </div>
                                                    <div className="salary-item">
                                                        <span>Medical Allowance</span>
                                                        <span>{formatCurrency(payroll.medical_allowance)}</span>
                                                    </div>
                                                    <div className="salary-item">
                                                        <span>Other Allowances</span>
                                                        <span>{formatCurrency(payroll.other_allowances)}</span>
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        <div className="salary-section">
                                            <h5>Calculations</h5>
                                            <div className="salary-item">
                                                <span>Gross Salary</span>
                                                <span>{formatCurrency(editMode
                                                    ? (parseFloat(payrollFormData.basic_salary || 0) +
                                                        parseFloat(payrollFormData.hra || payroll?.hra || 0) +
                                                        parseFloat(payrollFormData.transport_allowance || payroll?.transport_allowance || 0) +
                                                        parseFloat(payrollFormData.medical_allowance || payroll?.medical_allowance || 0) +
                                                        parseFloat(payrollFormData.other_allowances || payroll?.other_allowances || 0))
                                                    : payroll.gross_salary)}</span>
                                            </div>
                                            <div className="salary-item">
                                                <span>Provident Fund (12%)</span>
                                                <span className="text-error">-{formatCurrency(editMode ? (parseFloat(payrollFormData.basic_salary || 0) * 0.12) : payroll.provident_fund)}</span>
                                            </div>
                                            <div className="salary-item">
                                                <span>Tax Deduction</span>
                                                <span className="text-error">-{formatCurrency(editMode
                                                    ? (payrollFormData.tax_deduction || payroll?.tax_deduction || 0)
                                                    : payroll.tax_deduction)}</span>
                                            </div>
                                            <div className="salary-item total">
                                                <span>Net Salary (Approx)</span>
                                                <span className="net-amount" style={{ fontSize: '1.2rem', color: 'var(--primary-600)' }}>
                                                    {formatCurrency(editMode
                                                        ? ((parseFloat(payrollFormData.basic_salary || 0) +
                                                            parseFloat(payrollFormData.hra || payroll?.hra || 0) +
                                                            parseFloat(payrollFormData.transport_allowance || payroll?.transport_allowance || 0) +
                                                            parseFloat(payrollFormData.medical_allowance || payroll?.medical_allowance || 0) +
                                                            parseFloat(payrollFormData.other_allowances || payroll?.other_allowances || 0)) -
                                                            (parseFloat(payrollFormData.basic_salary || 0) * 0.12) -
                                                            parseFloat(payrollFormData.tax_deduction || payroll?.tax_deduction || 0) -
                                                            parseFloat(payrollFormData.other_deductions || payroll?.other_deductions || 0))
                                                        : payroll.net_salary)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Edit mode: Additional Allowances Inputs */}
                                    {editMode && (
                                        <div className="mt-6 border-t pt-4">
                                            <h5 className="mb-4 text-sm font-semibold text-gray-500">Additional Components override (Optional)</h5>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="form-group">
                                                    <label className="label">Transport Allowance</label>
                                                    <input
                                                        type="number"
                                                        name="transport_allowance"
                                                        className="input input-bordered"
                                                        value={payrollFormData.transport_allowance}
                                                        onChange={handleChange}
                                                    />
                                                </div>
                                                <div className="form-group">
                                                    <label className="label">Other Allowances</label>
                                                    <input
                                                        type="number"
                                                        name="other_allowances"
                                                        className="input input-bordered"
                                                        value={payrollFormData.other_allowances}
                                                        onChange={handleChange}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <p className="text-muted text-center">Salary structure not configured yet</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <style>{`
        .mb-md { margin-bottom: var(--spacing-md); }
        .tabs {
          display: flex;
          gap: 0.5rem;
          margin-bottom: var(--spacing-lg);
          border-bottom: 2px solid var(--gray-200);
        }
        .tab {
          padding: 0.75rem 1.5rem;
          background: none;
          border: none;
          cursor: pointer;
          font-weight: 500;
          color: var(--gray-500);
          border-bottom: 2px solid transparent;
          margin-bottom: -2px;
          transition: all var(--transition-fast);
        }
        .tab:hover { color: var(--gray-700); }
        .tab.active {
          color: var(--primary-600);
          border-bottom-color: var(--primary-600);
        }
        .tab-content {
          animation: fadeIn 0.3s ease;
        }
        .info-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: var(--spacing-lg);
        }
        .full-width { grid-column: 1 / -1; }
        .info-value {
          display: block;
          color: var(--gray-800);
          font-weight: 500;
        }
        .salary-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: var(--spacing-xl);
        }
        .salary-section h5 {
          color: var(--gray-500);
          font-size: 0.875rem;
          text-transform: uppercase;
          margin-bottom: 1rem;
        }
        .salary-item {
          display: flex;
          justify-content: space-between;
          padding: 0.5rem 0;
          border-bottom: 1px solid var(--gray-100);
        }
        .salary-item.total {
          font-weight: 600;
          border-bottom: 2px solid var(--gray-200);
        }
        .net-salary-box {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-lg);
          background: linear-gradient(135deg, var(--primary-500), var(--primary-600));
          border-radius: var(--radius-lg);
          color: white;
          margin-top: var(--spacing-xl);
        }
        .net-amount {
          font-size: 1.5rem;
          font-weight: 700;
        }
        .form-textarea {
          resize: vertical;
          min-height: 80px;
        }
      `}</style>
        </div>
    );
};

export default EmployeeDetail;
