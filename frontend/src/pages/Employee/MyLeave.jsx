import { useState, useEffect } from 'react';
import { leaveAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { formatToIST, getTomorrowIST, calculateDays } from '../../utils/dateUtils';

const MyLeave = () => {
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [leaves, setLeaves] = useState([]);
    const [balance, setBalance] = useState(null);
    const [leaveTypes, setLeaveTypes] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        leave_type: '',
        start_date: '',
        end_date: '',
        reason: '',
        certificate: null,
    });
    const [totalDays, setTotalDays] = useState(0);

    useEffect(() => {
        loadData();
    }, []);

    // Calculate total days when dates change
    useEffect(() => {
        if (formData.start_date && formData.end_date) {
            const days = calculateDays(formData.start_date, formData.end_date);
            setTotalDays(days);
        } else {
            setTotalDays(0);
        }
    }, [formData.start_date, formData.end_date]);

    const loadData = async () => {
        try {
            const [leavesRes, balanceRes, typesRes] = await Promise.all([
                leaveAPI.getMyRequests(),
                leaveAPI.getMyBalance(),
                leaveAPI.getLeaveTypes(),
            ]);

            setLeaves(leavesRes.data?.results || leavesRes.data || []);
            setBalance(balanceRes.data);
            setLeaveTypes(typesRes.data || []);
        } catch (error) {
            console.error('Error loading leave data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value, files } = e.target;
        if (name === 'certificate') {
            setFormData(prev => ({ ...prev, certificate: files[0] }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const data = new FormData();
            data.append('leave_type', formData.leave_type);
            data.append('start_date', formData.start_date);
            data.append('end_date', formData.end_date);
            data.append('reason', formData.reason);

            if (formData.certificate) {
                data.append('certificate', formData.certificate);
            }

            await leaveAPI.createRequest(data);
            toast.success('Leave request submitted successfully!');
            setShowForm(false);
            setFormData({ leave_type: '', start_date: '', end_date: '', reason: '', certificate: null });
            loadData();
        } catch (error) {
            // Handle validation errors from backend
            if (error.response?.data) {
                const errorData = error.response.data;

                // Check for field-specific errors
                if (errorData.leave_type) {
                    toast.error(Array.isArray(errorData.leave_type) ? errorData.leave_type[0] : errorData.leave_type);
                } else if (errorData.start_date) {
                    toast.error(Array.isArray(errorData.start_date) ? errorData.start_date[0] : errorData.start_date);
                } else if (errorData.end_date) {
                    toast.error(Array.isArray(errorData.end_date) ? errorData.end_date[0] : errorData.end_date);
                } else if (errorData.certificate) {
                    toast.error(Array.isArray(errorData.certificate) ? errorData.certificate[0] : errorData.certificate);
                } else if (errorData.detail) {
                    toast.error(errorData.detail);
                } else if (errorData.non_field_errors) {
                    toast.error(Array.isArray(errorData.non_field_errors) ? errorData.non_field_errors[0] : errorData.non_field_errors);
                } else {
                    // Show first error found
                    const firstError = Object.values(errorData)[0];
                    toast.error(Array.isArray(firstError) ? firstError[0] : firstError);
                }
            } else {
                toast.error('Failed to submit leave request');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancel = async (id) => {
        try {
            await leaveAPI.cancelRequest(id);
            toast.success('Leave request cancelled');
            loadData();
        } catch (error) {
            toast.error('Failed to cancel request');
        }
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            PENDING: { class: 'badge-warning', label: 'Pending' },
            APPROVED: { class: 'badge-success', label: 'Approved' },
            REJECTED: { class: 'badge-error', label: 'Rejected' },
            CANCELLED: { class: 'badge-gray', label: 'Cancelled' },
        };
        const config = statusMap[status] || { class: 'badge-gray', label: status };
        return <span className={`badge ${config.class}`}>{config.label}</span>;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center" style={{ minHeight: '400px' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="leave-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Leave Management</h1>
                    <p className="page-subtitle">Apply for leave and track your requests</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                    {showForm ? '✕ Cancel' : '+ Apply for Leave'}
                </button>
            </div>

            {/* Leave Balance */}
            {balance && (
                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-icon primary">🏖️</div>
                        <div className="stat-content">
                            <div className="stat-label">Paid Leave</div>
                            <div className="stat-value">{balance.paid_leave_remaining}</div>
                            <div className="stat-change">of {balance.paid_leave} remaining</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon warning">🏥</div>
                        <div className="stat-content">
                            <div className="stat-label">Sick Leave</div>
                            <div className="stat-value">{balance.sick_leave_remaining}</div>
                            <div className="stat-change">of {balance.sick_leave} remaining</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon secondary">📋</div>
                        <div className="stat-content">
                            <div className="stat-label">Unpaid Leave</div>
                            <div className="stat-value">{balance.unpaid_leave_used || 0}</div>
                            <div className="stat-change">days taken (unlimited)</div>
                        </div>
                    </div>
                </div>
            )}

            {/* Leave Application Form */}
            {showForm && (
                <div className="content-card mb-lg animate-fade-in">
                    <div className="content-card-header">
                        <h4 className="content-card-title">Apply for Leave</h4>
                    </div>
                    <div className="content-card-body">
                        <form onSubmit={handleSubmit} className="leave-form">
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Leave Type *</label>
                                    <select
                                        name="leave_type"
                                        className="form-select"
                                        value={formData.leave_type}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Select type</option>
                                        {leaveTypes.map(type => (
                                            <option key={type.value} value={type.value}>{type.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Start Date *</label>
                                    <input
                                        type="date"
                                        name="start_date"
                                        className="form-input"
                                        value={formData.start_date}
                                        onChange={handleChange}
                                        min={formData.leave_type === 'SICK' ? undefined : getTomorrowIST()}
                                        required
                                    />
                                    {formData.leave_type !== 'SICK' && (
                                        <small className="text-muted">Cannot apply for today or past dates (except sick leave)</small>
                                    )}
                                </div>
                                <div className="form-group">
                                    <label className="form-label">End Date *</label>
                                    <input
                                        type="date"
                                        name="end_date"
                                        className="form-input"
                                        value={formData.end_date}
                                        onChange={handleChange}
                                        min={formData.start_date || (formData.leave_type === 'SICK' ? undefined : getTomorrowIST())}
                                        required
                                    />
                                </div>
                            </div>

                            {/* Display Total Days */}
                            {totalDays > 0 && (
                                <div className="total-days-info">
                                    <span className="total-days-label">Total Leave Days:</span>
                                    <span className="total-days-value">{totalDays} {totalDays === 1 ? 'day' : 'days'}</span>
                                </div>
                            )}

                            {/* Sick Leave Certificate Upload */}
                            {formData.leave_type === 'SICK' && (
                                <div className="form-group mb-4">
                                    <label className="form-label">Medical Certificate (Required) *</label>
                                    <input
                                        type="file"
                                        name="certificate"
                                        className="form-input"
                                        onChange={handleChange}
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        required
                                    />
                                    <small className="text-muted">Please upload a valid medical certificate (PDF, JPG, PNG)</small>
                                </div>
                            )}

                            <div className="form-group">
                                <label className="form-label">Reason *</label>
                                <textarea
                                    name="reason"
                                    className="form-textarea"
                                    value={formData.reason}
                                    onChange={handleChange}
                                    placeholder="Please provide a reason for your leave request"
                                    rows={3}
                                    required
                                />
                            </div>
                            <button type="submit" className="btn btn-primary" disabled={submitting}>
                                {submitting ? 'Submitting...' : 'Submit Request'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Leave Requests List */}
            <div className="content-card">
                <div className="content-card-header">
                    <h4 className="content-card-title">My Leave Requests</h4>
                </div>
                <div className="content-card-body">
                    {leaves.length === 0 ? (
                        <p className="text-center text-muted">No leave requests found</p>
                    ) : (
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Type</th>
                                        <th>From</th>
                                        <th>To</th>
                                        <th>Days</th>
                                        <th>Certificate</th>
                                        <th>Status</th>
                                        <th>Applied On</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {leaves.map((leave) => (
                                        <tr key={leave.id}>
                                            <td>{leave.leave_type}</td>
                                            <td>{formatToIST(leave.start_date, 'MMM dd, yyyy')}</td>
                                            <td>{formatToIST(leave.end_date, 'MMM dd, yyyy')}</td>
                                            <td>{leave.days_count}</td>
                                            <td>
                                                {leave.certificate_url || leave.certificate ? (
                                                    <a
                                                        href={leave.certificate_url || leave.certificate}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-primary hover:underline"
                                                    >
                                                        View
                                                    </a>
                                                ) : '-'}
                                            </td>
                                            <td>{getStatusBadge(leave.status)}</td>
                                            <td>{formatToIST(leave.created_at, 'MMM dd, yyyy')}</td>
                                            <td>
                                                {leave.status === 'PENDING' && (
                                                    <button
                                                        className="btn btn-sm btn-secondary"
                                                        onClick={() => handleCancel(leave.id)}
                                                    >
                                                        Cancel
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 1rem;
        }
        .leave-form .form-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
          margin-bottom: 1rem;
        }
        .form-textarea {
          resize: vertical;
          min-height: 80px;
        }
        .mb-lg { margin-bottom: var(--spacing-lg); }
        .total-days-info {
          background: linear-gradient(135deg, var(--primary-600) 0%, var(--primary-700) 100%);
          padding: 1rem 1.5rem;
          border-radius: 8px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        .total-days-label {
          color: rgba(255,255,255,0.9);
          font-size: 0.95rem;
          font-weight: 500;
        }
        .total-days-value {
          color: white;
          font-size: 1.5rem;
          font-weight: 700;
          letter-spacing: 0.5px;
        }
      `}</style>
        </div>
    );
};

export default MyLeave;
