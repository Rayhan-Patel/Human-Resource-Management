import { useState, useEffect } from 'react';
import { leaveAPI } from '../../services/api';
import toast from 'react-hot-toast';

const LeavePolicy = () => {
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [policies, setPolicies] = useState([]);
    const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

    // Form data for next year's policy
    const [formData, setFormData] = useState({
        paid_leave_days: 12,
        sick_leave_days: 6,
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const response = await leaveAPI.getPolicy();
            // Sort by year
            const sortedPolicies = (response.data || []).sort((a, b) => a.year - b.year);
            setPolicies(sortedPolicies);

            // Initialize form with next year's data if it exists, or current year's
            const nextYear = currentYear + 1;
            const nextPolicy = sortedPolicies.find(p => p.year === nextYear);
            const currentPolicy = sortedPolicies.find(p => p.year === currentYear);

            if (nextPolicy) {
                setFormData({
                    paid_leave_days: nextPolicy.paid_leave_days,
                    sick_leave_days: nextPolicy.sick_leave_days,
                });
            } else if (currentPolicy) {
                setFormData({
                    paid_leave_days: currentPolicy.paid_leave_days,
                    sick_leave_days: currentPolicy.sick_leave_days,
                });
            }
        } catch (error) {
            console.error('Error loading policies:', error);
            toast.error('Failed to load leave policies');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: parseInt(value) || 0 }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await leaveAPI.updatePolicy(formData);
            toast.success(`Leave policy updated for ${currentYear + 1}`);
            loadData();
        } catch (error) {
            toast.error('Failed to update leave policy');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="spinner"></div>
            </div>
        );
    }

    const currentPolicy = policies.find(p => p.year === currentYear);

    return (
        <div className="policy-page">
            <div className="page-header">
                <h1 className="page-title">Leave Policy Management ⚖️</h1>
                <p className="page-subtitle">Configure company leave limits for employees</p>
            </div>

            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 'var(--spacing-lg)' }}>
                {/* Current Year Policy - Read Only */}
                <div className="content-card">
                    <div className="content-card-body">
                        {currentPolicy ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                                <div className="stat-card" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
                                    <div className="stat-icon" style={{ background: 'rgba(255,255,255,0.2)' }}>🏖️</div>
                                    <div className="stat-content">
                                        <div className="stat-label" style={{ color: 'rgba(255,255,255,0.9)' }}>Paid Leave</div>
                                        <div className="stat-value">{currentPolicy.paid_leave_days} Days</div>
                                    </div>
                                </div>
                                <div className="stat-card" style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white' }}>
                                    <div className="stat-icon" style={{ background: 'rgba(255,255,255,0.2)' }}>🤒</div>
                                    <div className="stat-content">
                                        <div className="stat-label" style={{ color: 'rgba(255,255,255,0.9)' }}>Sick Leave</div>
                                        <div className="stat-value">{currentPolicy.sick_leave_days} Days</div>
                                    </div>
                                </div>
                                <div className="stat-card" style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white' }}>
                                    <div className="stat-icon" style={{ background: 'rgba(255,255,255,0.2)' }}>📅</div>
                                    <div className="stat-content">
                                        <div className="stat-label" style={{ color: 'rgba(255,255,255,0.9)' }}>Unpaid Leave</div>
                                        <div className="stat-value">Unlimited</div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="empty-state" style={{ padding: 'var(--spacing-xl)', textAlign: 'center' }}>
                                <div style={{ fontSize: '3rem', marginBottom: 'var(--spacing-md)' }}>📋</div>
                                <p className="text-muted">No policy defined for current year.</p>
                            </div>
                        )}
                        <div className="alert alert-info" style={{ marginTop: 'var(--spacing-lg)' }}>
                            <span className="alert-icon">ℹ️</span>
                            <span>Current year policies are locked to ensure data consistency.</span>
                        </div>
                    </div>
                </div>

                {/* Next Year Policy - Editable */}
                <div className="content-card">
                    <div className="content-card-header" style={{ background: 'linear-gradient(135deg, var(--warning-light) 0%, var(--warning) 100%)' }}>
                        <div className="flex items-center justify-between">
                            <h3 className="content-card-title" style={{ color: 'white', margin: 0 }}>
                                Next Year Policy ({currentYear + 1})
                            </h3>
                        </div>
                    </div>
                    <div className="content-card-body">
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">🏖️ Paid Leave Days</label>
                                <input
                                    type="number"
                                    name="paid_leave_days"
                                    className="form-control"
                                    value={formData.paid_leave_days}
                                    onChange={handleChange}
                                    min="0"
                                    max="365"
                                    required
                                />
                                <span className="form-hint">Annual paid leave allocation per employee</span>
                            </div>

                            <div className="form-group">
                                <label className="form-label">🤒 Sick Leave Days</label>
                                <input
                                    type="number"
                                    name="sick_leave_days"
                                    className="form-control"
                                    value={formData.sick_leave_days}
                                    onChange={handleChange}
                                    min="0"
                                    max="365"
                                    required
                                />
                                <span className="form-hint">Sick leave allocation with certificate requirement</span>
                            </div>

                            <div className="form-group">
                                <label className="form-label">📅 Unpaid Leave</label>
                                <div className="form-control" style={{ background: 'var(--gray-50)', cursor: 'not-allowed' }}>
                                    Unlimited (No restrictions)
                                </div>
                                <span className="form-hint">Employees can request unlimited unpaid leaves</span>
                            </div>

                            <div className="alert alert-warning">
                                <span className="alert-icon">⚡</span>
                                <div>
                                    <strong>Auto-activation:</strong> Changes will take effect automatically on January 1, {currentYear + 1}
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary btn-lg w-full"
                                disabled={submitting}
                                style={{ marginTop: 'var(--spacing-lg)' }}
                            >
                                {submitting ? '💾 Saving...' : '💾 Save Policy Changes'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* Historical Policies */}
            {policies.length > 2 && (
                <div className="content-card" style={{ marginTop: 'var(--spacing-lg)' }}>
                    <div className="content-card-header">
                        <h3 className="content-card-title">📜 Historical Policies</h3>
                    </div>
                    <div className="content-card-body">
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Year</th>
                                        <th>Paid Leave</th>
                                        <th>Sick Leave</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {policies
                                        .filter(p => p.year < currentYear)
                                        .reverse()
                                        .map(policy => (
                                            <tr key={policy.id}>
                                                <td>{policy.year}</td>
                                                <td>{policy.paid_leave_days} days</td>
                                                <td>{policy.sick_leave_days} days</td>
                                                <td>
                                                    <span className="badge badge-gray">Archived</span>
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LeavePolicy;
