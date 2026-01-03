import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const ChangePassword = () => {
    const navigate = useNavigate();
    const { checkAuth, user } = useAuth();
    const [formData, setFormData] = useState({
        old_password: '',
        new_password: '',
        confirm_password: '',
    });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        // Clear error for this field
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.old_password) {
            newErrors.old_password = 'Current password is required';
        }

        if (!formData.new_password) {
            newErrors.new_password = 'New password is required';
        } else if (formData.new_password.length < 8) {
            newErrors.new_password = 'Password must be at least 8 characters';
        }

        if (!formData.confirm_password) {
            newErrors.confirm_password = 'Please confirm your new password';
        } else if (formData.new_password !== formData.confirm_password) {
            newErrors.confirm_password = 'Passwords do not match';
        }

        if (formData.old_password === formData.new_password) {
            newErrors.new_password = 'New password must be different from current password';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);
        try {
            await authAPI.changePassword({
                old_password: formData.old_password,
                new_password: formData.new_password,
            });

            toast.success('Password changed successfully!');

            // Refresh user data to get updated must_change_password flag
            await checkAuth();

            // Redirect based on role
            if (user?.role === 'ADMIN' || user?.role === 'HR') {
                navigate('/admin');
            } else {
                navigate('/dashboard');
            }
        } catch (error) {
            if (error.response?.data) {
                const errorData = error.response.data;
                if (errorData.old_password) {
                    setErrors({ old_password: errorData.old_password[0] || errorData.old_password });
                } else if (errorData.new_password) {
                    setErrors({ new_password: errorData.new_password[0] || errorData.new_password });
                } else {
                    toast.error(errorData.detail || 'Failed to change password');
                }
            } else {
                toast.error('Failed to change password');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%)',
            padding: 'var(--spacing-lg)'
        }}>
            <div className="content-card" style={{
                maxWidth: '500px',
                width: '100%',
                animation: 'fade-in 0.3s ease-out',
                boxShadow: 'var(--shadow-xl)'
            }}>
                <div className="content-card-header" style={{
                    background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%)',
                    color: 'white',
                    textAlign: 'center',
                    padding: 'var(--spacing-xl)'
                }}>
                    <div style={{ fontSize: '3rem', marginBottom: 'var(--spacing-sm)' }}>🔒</div>
                    <h1 style={{ fontSize: '1.75rem', fontWeight: '700', marginBottom: 'var(--spacing-xs)' }}>
                        Change Password
                    </h1>
                    <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem' }}>
                        For security reasons, you must change your temporary password
                    </p>
                </div>

                <div className="content-card-body" style={{ padding: 'var(--spacing-xl)' }}>
                    <div className="alert alert-warning" style={{ marginBottom: 'var(--spacing-lg)' }}>
                        <span className="alert-icon">⚠️</span>
                        <div>
                            <strong>First-time login detected</strong>
                            <br />
                            <small>Please set a new secure password to continue</small>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span>🔑</span> Current Password
                                </span>
                            </label>
                            <input
                                type="password"
                                name="old_password"
                                className={`form-control ${errors.old_password ? 'error' : ''}`}
                                value={formData.old_password}
                                onChange={handleChange}
                                placeholder="Enter your temporary password"
                                autoFocus
                            />
                            {errors.old_password && (
                                <span className="form-error">{errors.old_password}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label className="form-label">
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span>🔐</span> New Password
                                </span>
                            </label>
                            <input
                                type="password"
                                name="new_password"
                                className={`form-control ${errors.new_password ? 'error' : ''}`}
                                value={formData.new_password}
                                onChange={handleChange}
                                placeholder="Enter new password (min 8 characters)"
                            />
                            {errors.new_password && (
                                <span className="form-error">{errors.new_password}</span>
                            )}
                            {!errors.new_password && formData.new_password && (
                                <span className="form-hint" style={{ color: formData.new_password.length >= 8 ? 'var(--success)' : 'var(--warning)' }}>
                                    {formData.new_password.length >= 8 ? '✓ Strong password' : '⚠️ Minimum 8 characters required'}
                                </span>
                            )}
                        </div>

                        <div className="form-group">
                            <label className="form-label">
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span>✅</span> Confirm New Password
                                </span>
                            </label>
                            <input
                                type="password"
                                name="confirm_password"
                                className={`form-control ${errors.confirm_password ? 'error' : ''}`}
                                value={formData.confirm_password}
                                onChange={handleChange}
                                placeholder="Re-enter new password"
                            />
                            {errors.confirm_password && (
                                <span className="form-error">{errors.confirm_password}</span>
                            )}
                            {!errors.confirm_password && formData.confirm_password && formData.new_password === formData.confirm_password && (
                                <span className="form-hint" style={{ color: 'var(--success)' }}>
                                    ✓ Passwords match
                                </span>
                            )}
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary btn-lg w-full"
                            disabled={loading}
                            style={{ marginTop: 'var(--spacing-lg)' }}
                        >
                            {loading ? (
                                <>
                                    <span className="spinner" style={{ width: '1rem', height: '1rem', marginRight: '0.5rem' }}></span>
                                    Changing Password...
                                </>
                            ) : (
                                <>🔒 Change Password & Continue</>
                            )}
                        </button>
                    </form>

                    <div style={{
                        marginTop: 'var(--spacing-lg)',
                        padding: 'var(--spacing-md)',
                        background: 'var(--gray-50)',
                        borderRadius: 'var(--radius-md)',
                        textAlign: 'center'
                    }}>
                        <p className="text-muted" style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                            Logged in as
                        </p>
                        <p style={{ fontWeight: '600', color: 'var(--primary)' }}>
                            {user?.employee_id}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChangePassword;
