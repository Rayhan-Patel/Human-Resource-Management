import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { employeeAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { formatToIST } from '../../utils/dateUtils';

const MyProfile = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [profile, setProfile] = useState(null);
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({});

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        try {
            const response = await employeeAPI.getMyProfile();
            setProfile(response.data);
            setFormData({
                phone: response.data.phone || '',
                address: response.data.address || '',
            });
        } catch (error) {
            toast.error('Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await employeeAPI.updateMyProfile(formData);
            await loadProfile();
            setEditMode(false);
            toast.success('Profile updated successfully!');
        } catch (error) {
            toast.error('Failed to update profile');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center" style={{ minHeight: '400px' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="profile-page">
            <div className="page-header">
                <h1 className="page-title">My Profile</h1>
                <p className="page-subtitle">View and manage your personal information</p>
            </div>

            <div className="profile-grid">
                {/* Profile Card */}
                <div className="content-card profile-main">
                    <div className="profile-header-section">
                        <div className="avatar avatar-xl">
                            {profile?.profile_picture ? (
                                <img src={profile.profile_picture} alt="Profile" />
                            ) : (
                                profile?.first_name?.[0] || user?.employee_id?.[0] || 'U'
                            )}
                        </div>
                        <div className="profile-header-info">
                            <h2>{profile?.first_name} {profile?.last_name}</h2>
                            <p className="text-muted">{profile?.designation || 'Employee'}</p>
                            <div className="flex gap-sm">
                                <span className="badge badge-primary">{profile?.department}</span>
                                <span className="badge badge-gray">{user?.role}</span>
                            </div>
                        </div>
                        {!editMode && (
                            <button className="btn btn-secondary" onClick={() => setEditMode(true)}>
                                ✏️ Edit
                            </button>
                        )}
                    </div>
                </div>

                {/* Personal Details */}
                <div className="content-card">
                    <div className="content-card-header">
                        <h4 className="content-card-title">Personal Details</h4>
                    </div>
                    <div className="content-card-body">
                        <div className="info-grid">
                            <div className="info-item">
                                <span className="info-label">Employee ID</span>
                                <span className="info-value">{user?.employee_id}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Email</span>
                                <span className="info-value">{user?.email}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Phone</span>
                                {editMode ? (
                                    <input
                                        type="text"
                                        name="phone"
                                        className="form-input"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        placeholder="Enter phone number"
                                    />
                                ) : (
                                    <span className="info-value">{profile?.phone || 'Not set'}</span>
                                )}
                            </div>
                            <div className="info-item">
                                <span className="info-label">Date of Birth</span>
                                <span className="info-value">
                                    {profile?.date_of_birth
                                        ? format(new Date(profile.date_of_birth), 'MMMM dd, yyyy')
                                        : 'Not set'}
                                </span>
                            </div>
                            <div className="info-item full-width">
                                <span className="info-label">Address</span>
                                {editMode ? (
                                    <textarea
                                        name="address"
                                        className="form-textarea"
                                        value={formData.address}
                                        onChange={handleChange}
                                        placeholder="Enter your address"
                                        rows={3}
                                    />
                                ) : (
                                    <span className="info-value">{profile?.address || 'Not set'}</span>
                                )}
                            </div>
                        </div>

                        {editMode && (
                            <div className="flex gap-md mt-lg">
                                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                                    {saving ? 'Saving...' : '💾 Save Changes'}
                                </button>
                                <button className="btn btn-secondary" onClick={() => setEditMode(false)}>
                                    Cancel
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Job Details */}
                <div className="content-card">
                    <div className="content-card-header">
                        <h4 className="content-card-title">Job Details</h4>
                    </div>
                    <div className="content-card-body">
                        <div className="info-grid">
                            <div className="info-item">
                                <span className="info-label">Department</span>
                                <span className="info-value">{profile?.department || 'Not assigned'}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Designation</span>
                                <span className="info-value">{profile?.designation || 'Not set'}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Joining Date</span>
                                <span className="info-value">
                                    {profile?.joining_date
                                        ? format(new Date(profile.joining_date), 'MMMM dd, yyyy')
                                        : 'Not set'}
                                </span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Role</span>
                                <span className="info-value">{user?.role === 'HR' ? 'HR Officer' : 'Employee'}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
        .profile-grid {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-lg);
        }
        .profile-main {
          padding: var(--spacing-xl);
        }
        .profile-header-section {
          display: flex;
          align-items: center;
          gap: var(--spacing-lg);
          flex-wrap: wrap;
        }
        .profile-header-info {
          flex: 1;
        }
        .profile-header-info h2 {
          margin-bottom: 0.25rem;
        }
        .profile-header-info p {
          margin-bottom: 0.5rem;
        }
        .info-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: var(--spacing-lg);
        }
        .info-item {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }
        .info-item.full-width {
          grid-column: 1 / -1;
        }
        .info-label {
          font-size: 0.875rem;
          color: var(--gray-500);
        }
        .info-value {
          font-weight: 500;
          color: var(--gray-800);
        }
        .mt-lg {
          margin-top: var(--spacing-lg);
        }
        .form-textarea {
          resize: vertical;
          min-height: 80px;
        }
      `}</style>
        </div>
    );
};

export default MyProfile;
