import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import './Auth.css';

const Signup = () => {
    const [formData, setFormData] = useState({
        company_name: '',
        full_name: '',
        email: '',
        phone: '',
        password: '',
        confirm_password: '',
    });
    const [logo, setLogo] = useState(null);
    const [logoPreview, setLogoPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const { registerCompany } = useAuth();
    const navigate = useNavigate();

    const MAX_LOGO_SIZE = 2 * 1024 * 1024; // 2MB

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Validate file size
            if (file.size > MAX_LOGO_SIZE) {
                setErrors(prev => ({ ...prev, logo: `Logo must be less than 2MB. Current: ${(file.size / (1024 * 1024)).toFixed(2)}MB` }));
                return;
            }
            // Validate file type
            const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            if (!allowedTypes.includes(file.type)) {
                setErrors(prev => ({ ...prev, logo: 'Only JPEG, PNG, GIF, and WebP images are allowed' }));
                return;
            }
            setLogo(file);
            setLogoPreview(URL.createObjectURL(file));
            setErrors(prev => ({ ...prev, logo: '' }));
        }
    };

    const removeLogo = () => {
        setLogo(null);
        setLogoPreview(null);
    };

    const validate = () => {
        const newErrors = {};

        if (!formData.company_name.trim()) {
            newErrors.company_name = 'Company name is required';
        }

        if (!formData.full_name.trim()) {
            newErrors.full_name = 'Full name is required';
        }

        if (!formData.email) {
            newErrors.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = 'Please enter a valid email';
        }

        if (!formData.password) {
            newErrors.password = 'Password is required';
        } else if (formData.password.length < 8) {
            newErrors.password = 'Password must be at least 8 characters';
        }

        if (formData.password !== formData.confirm_password) {
            newErrors.confirm_password = 'Passwords do not match';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setLoading(true);
        try {
            // Create FormData for file upload
            const submitData = new FormData();
            Object.keys(formData).forEach(key => {
                submitData.append(key, formData[key]);
            });
            if (logo) {
                submitData.append('logo', logo);
            }

            await registerCompany(submitData);
            toast.success('Company registered successfully!');
            navigate('/admin');
        } catch (error) {
            const data = error.response?.data;
            if (data) {
                const newErrors = {};
                Object.keys(data).forEach(key => {
                    newErrors[key] = Array.isArray(data[key]) ? data[key][0] : data[key];
                });
                setErrors(newErrors);
            } else {
                toast.error('Registration failed. Please try again.');
            }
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
                        <h1 className="brand-tagline">Start managing your team today.</h1>
                        <p className="brand-description">
                            Create your company account and get instant access to all HR tools.
                            Streamline attendance, leaves, and payroll management.
                        </p>
                        <div className="brand-features">
                            <div className="feature">
                                <span className="feature-icon">✓</span>
                                <span>Free Setup</span>
                            </div>
                            <div className="feature">
                                <span className="feature-icon">✓</span>
                                <span>Unlimited Employees</span>
                            </div>
                            <div className="feature">
                                <span className="feature-icon">✓</span>
                                <span>Secure & Private</span>
                            </div>
                            <div className="feature">
                                <span className="feature-icon">✓</span>
                                <span>24/7 Support</span>
                            </div>
                        </div>
                    </div>
                    <div className="branding-decoration">
                        <div className="decoration-circle circle-1"></div>
                        <div className="decoration-circle circle-2"></div>
                        <div className="decoration-circle circle-3"></div>
                    </div>
                </div>

                {/* Right Panel - Signup Form */}
                <div className="auth-form-container">
                    <div className="auth-form-wrapper">
                        <div className="auth-header">
                            <h2>Create Company Account</h2>
                            <p>Register your company to get started</p>
                        </div>

                        <form onSubmit={handleSubmit} className="auth-form">
                            <div className="form-group">
                                <label className="form-label">Company Name *</label>
                                <input
                                    type="text"
                                    name="company_name"
                                    className={`form-input ${errors.company_name ? 'error' : ''}`}
                                    placeholder="e.g., Acme Corporation"
                                    value={formData.company_name}
                                    onChange={handleChange}
                                    disabled={loading}
                                />
                                {errors.company_name && <span className="form-error">{errors.company_name}</span>}
                            </div>

                            {/* Company Logo Upload */}
                            <div className="form-group">
                                <label className="form-label">Company Logo</label>
                                <div className="logo-upload-container">
                                    {logoPreview ? (
                                        <div className="logo-preview">
                                            <img src={logoPreview} alt="Logo Preview" className="logo-preview-img" />
                                            <button
                                                type="button"
                                                className="logo-remove-btn"
                                                onClick={removeLogo}
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ) : (
                                        <label className="logo-upload-box">
                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/gif,image/webp"
                                                onChange={handleLogoChange}
                                                disabled={loading}
                                                style={{ display: 'none' }}
                                            />
                                            <span className="upload-icon">📷</span>
                                            <span className="upload-text">Click to upload logo</span>
                                            <span className="upload-hint">Max 2MB • JPEG, PNG, GIF, WebP</span>
                                        </label>
                                    )}
                                </div>
                                {errors.logo && <span className="form-error">{errors.logo}</span>}
                            </div>

                            <div className="form-group">
                                <label className="form-label">Your Full Name *</label>
                                <input
                                    type="text"
                                    name="full_name"
                                    className={`form-input ${errors.full_name ? 'error' : ''}`}
                                    placeholder="e.g., John Doe"
                                    value={formData.full_name}
                                    onChange={handleChange}
                                    disabled={loading}
                                />
                                {errors.full_name && <span className="form-error">{errors.full_name}</span>}
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Email Address *</label>
                                    <input
                                        type="email"
                                        name="email"
                                        className={`form-input ${errors.email ? 'error' : ''}`}
                                        placeholder="you@company.com"
                                        value={formData.email}
                                        onChange={handleChange}
                                        disabled={loading}
                                    />
                                    {errors.email && <span className="form-error">{errors.email}</span>}
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Phone Number</label>
                                    <input
                                        type="tel"
                                        name="phone"
                                        className={`form-input ${errors.phone ? 'error' : ''}`}
                                        placeholder="+91 98765 43210"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        disabled={loading}
                                    />
                                    {errors.phone && <span className="form-error">{errors.phone}</span>}
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Password *</label>
                                    <input
                                        type="password"
                                        name="password"
                                        className={`form-input ${errors.password ? 'error' : ''}`}
                                        placeholder="Min. 8 characters"
                                        value={formData.password}
                                        onChange={handleChange}
                                        disabled={loading}
                                    />
                                    {errors.password && <span className="form-error">{errors.password}</span>}
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Confirm Password *</label>
                                    <input
                                        type="password"
                                        name="confirm_password"
                                        className={`form-input ${errors.confirm_password ? 'error' : ''}`}
                                        placeholder="Confirm password"
                                        value={formData.confirm_password}
                                        onChange={handleChange}
                                        disabled={loading}
                                    />
                                    {errors.confirm_password && <span className="form-error">{errors.confirm_password}</span>}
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
                                        Creating Account...
                                    </>
                                ) : (
                                    'Create Company Account'
                                )}
                            </button>
                        </form>

                        <div className="auth-footer">
                            <p>
                                Already have an account?{' '}
                                <Link to="/login" className="auth-link">Sign in</Link>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Signup;
