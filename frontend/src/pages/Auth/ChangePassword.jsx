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
        <div className="auth-container">
            <div className="auth-card">
                <div className="auth-header">
                    <div className="auth-logo">
                        <span className="logo-icon">🔒</span>
                        <h1 className="logo-text">Change Password</h1>
                    </div>
                    <p className="auth-subtitle">
                        For security reasons, you must change your temporary password before continuing.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-group">
                        <label className="form-label">Current Password</label>
                        <input
                            type="password"
                            name="old_password"
                            className={`form-control ${errors.old_password ? 'error' : ''}`}
                            value={formData.old_password}
                            onChange={handleChange}
                            placeholder="Enter your current password"
                        />
                        {errors.old_password && (
                            <span className="error-message">{errors.old_password}</span>
                        )}
                    </div>

                    <div className="form-group">
                        <label className="form-label">New Password</label>
                        <input
                            type="password"
                            name="new_password"
                            className={`form-control ${errors.new_password ? 'error' : ''}`}
                            value={formData.new_password}
                            onChange={handleChange}
                            placeholder="Enter new password (min 8 characters)"
                        />
                        {errors.new_password && (
                            <span className="error-message">{errors.new_password}</span>
                        )}
                    </div>

                    <div className="form-group">
                        <label className="form-label">Confirm New Password</label>
                        <input
                            type="password"
                            name="confirm_password"
                            className={`form-control ${errors.confirm_password ? 'error' : ''}`}
                            value={formData.confirm_password}
                            onChange={handleChange}
                            placeholder="Re-enter new password"
                        />
                        {errors.confirm_password && (
                            <span className="error-message">{errors.confirm_password}</span>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary btn-lg w-full"
                        disabled={loading}
                    >
                        {loading ? 'Changing Password...' : 'Change Password'}
                    </button>
                </form>

                <div className="auth-footer">
                    <p className="text-muted text-sm">
                        Employee ID: <strong>{user?.employee_id}</strong>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ChangePassword;
