import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import './Auth.css';

const Login = () => {
    const [formData, setFormData] = useState({
        identifier: '', // Can be email or employee_id
        password: '',
    });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [showPassword, setShowPassword] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const validate = () => {
        const newErrors = {};
        if (!formData.identifier) newErrors.identifier = 'Email or Employee ID is required';
        if (!formData.password) newErrors.password = 'Password is required';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setLoading(true);
        try {
            // Determine if identifier is email or employee_id
            const isEmail = formData.identifier.includes('@');
            const loginData = {
                [isEmail ? 'email' : 'employee_id']: formData.identifier,
                password: formData.password,
            };

            const user = await login(loginData.email || '', loginData.password, loginData.employee_id);
            toast.success('Welcome back!');

            // Redirect based on role
            if (user.role === 'HR') {
                navigate('/admin');
            } else {
                navigate('/dashboard');
            }
        } catch (error) {
            const message = error.response?.data?.detail || 'Invalid email or password';
            toast.error(message);
            setErrors({ general: message });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-container">
                {/* Left Panel - Branding */}
                <div className="auth-branding">
                    <div className="branding-content">
                        <div className="brand-logo">
                            <span className="logo-icon">🌊</span>
                            <span className="logo-text">Dayflow</span>
                        </div>
                        <h1 className="brand-tagline">Every workday, perfectly aligned.</h1>
                        <p className="brand-description">
                            Streamline your HR operations with our comprehensive management system.
                            Track attendance, manage leaves, process payroll, and more.
                        </p>
                        <div className="brand-features">
                            <div className="feature">
                                <span className="feature-icon">✓</span>
                                <span>Employee Management</span>
                            </div>
                            <div className="feature">
                                <span className="feature-icon">✓</span>
                                <span>Attendance Tracking</span>
                            </div>
                            <div className="feature">
                                <span className="feature-icon">✓</span>
                                <span>Leave Management</span>
                            </div>
                            <div className="feature">
                                <span className="feature-icon">✓</span>
                                <span>Payroll Processing</span>
                            </div>
                        </div>
                    </div>
                    <div className="branding-decoration">
                        <div className="decoration-circle circle-1"></div>
                        <div className="decoration-circle circle-2"></div>
                        <div className="decoration-circle circle-3"></div>
                    </div>
                </div>

                {/* Right Panel - Login Form */}
                <div className="auth-form-container">
                    <div className="auth-form-wrapper">
                        <div className="auth-header">
                            <h2>Welcome Back</h2>
                            <p>Sign in to your account to continue</p>
                        </div>

                        <form onSubmit={handleSubmit} className="auth-form">
                            {errors.general && (
                                <div className="alert alert-error">
                                    {errors.general}
                                </div>
                            )}

                            <div className="form-group">
                                <label className="form-label">Email or Employee ID</label>
                                <input
                                    type="text"
                                    name="identifier"
                                    className={`form-input ${errors.identifier ? 'error' : ''}`}
                                    placeholder="you@company.com or EMP001"
                                    value={formData.identifier}
                                    onChange={handleChange}
                                    disabled={loading}
                                />
                                {errors.identifier && <span className="form-error">{errors.identifier}</span>}
                            </div>


                            <div className="form-group">
                                <label className="form-label">Password</label>
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    className={`form-input ${errors.password ? 'error' : ''}`}
                                    placeholder="Enter your password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    disabled={loading}
                                />
                                {errors.password && <span className="form-error">{errors.password}</span>}
                                <div className="show-password-checkbox">
                                    <input
                                        type="checkbox"
                                        id="show-password"
                                        checked={showPassword}
                                        onChange={(e) => setShowPassword(e.target.checked)}
                                    />
                                    <label htmlFor="show-password">Show password</label>
                                </div>
                            </div>


                            <button
                                type="submit"
                                className="btn btn-primary btn-lg w-full"
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <span className="spinner" style={{ width: '1rem', height: '1rem' }}></span>
                                        Signing in...
                                    </>
                                ) : (
                                    'Sign In'
                                )}
                            </button>
                        </form>

                        <div className="auth-footer">
                            <p>
                                Contact your HR administrator for account access
                            </p>
                            <p style={{ marginTop: '0.5rem' }}>
                                <Link to="/signup" className="auth-link">
                                    Register your company →
                                </Link>
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                .show-password-checkbox {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    margin-top: 0.5rem;
                }
                .show-password-checkbox input[type="checkbox"] {
                    width: 1rem;
                    height: 1rem;
                    cursor: pointer;
                    accent-color: var(--primary-500);
                }
                .show-password-checkbox label {
                    font-size: 0.875rem;
                    color: var(--gray-600);
                    cursor: pointer;
                    user-select: none;
                }
            `}</style>
        </div>
    );
};

export default Login;
