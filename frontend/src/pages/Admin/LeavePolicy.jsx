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
        casual_leave_days: 6,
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
                    casual_leave_days: nextPolicy.casual_leave_days,
                });
            } else if (currentPolicy) {
                setFormData({
                    paid_leave_days: currentPolicy.paid_leave_days,
                    sick_leave_days: currentPolicy.sick_leave_days,
                    casual_leave_days: currentPolicy.casual_leave_days,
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
            <div className="page-header mb-8">
                <h1 className="text-2xl font-bold text-gray-900">Leave Policy Management</h1>
                <p className="text-gray-600">Configure company leave limits (Effective from next year)</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Current Year Policy - Read Only */}
                <div className="content-card">
                    <div className="content-card-header bg-gray-50 border-b border-gray-100 p-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-semibold text-gray-900">Current Year Policy ({currentYear})</h3>
                            <span className="badge badge-success">Active</span>
                        </div>
                    </div>
                    <div className="content-card-body p-6">
                        {currentPolicy ? (
                            <div className="space-y-4">
                                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                    <span className="text-gray-700 font-medium">Paid Leave</span>
                                    <span className="text-gray-900 font-bold">{currentPolicy.paid_leave_days} Days</span>
                                </div>
                                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                    <span className="text-gray-700 font-medium">Sick Leave</span>
                                    <span className="text-gray-900 font-bold">{currentPolicy.sick_leave_days} Days</span>
                                </div>
                                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                    <span className="text-gray-700 font-medium">Casual Leave</span>
                                    <span className="text-gray-900 font-bold">{currentPolicy.casual_leave_days} Days</span>
                                </div>
                            </div>
                        ) : (
                            <p className="text-gray-500 italic">No policy defined for current year.</p>
                        )}
                        <div className="mt-6 p-4 bg-yellow-50 text-yellow-800 rounded-lg text-sm">
                            <i className="fas fa-info-circle mr-2"></i>
                            Current year policies cannot be edited directly to ensure data consistency.
                        </div>
                    </div>
                </div>

                {/* Next Year Policy - Editable */}
                <div className="content-card">
                    <div className="content-card-header bg-primary/5 border-b border-primary/10 p-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-semibold text-primary">Next Year Policy ({currentYear + 1})</h3>
                            <span className="badge badge-warning">Upcoming</span>
                        </div>
                    </div>
                    <div className="content-card-body p-6">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="form-group">
                                <label className="label">Paid Leave Days</label>
                                <input
                                    type="number"
                                    name="paid_leave_days"
                                    className="input input-bordered w-full"
                                    value={formData.paid_leave_days}
                                    onChange={handleChange}
                                    min="0"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="label">Sick Leave Days</label>
                                <input
                                    type="number"
                                    name="sick_leave_days"
                                    className="input input-bordered w-full"
                                    value={formData.sick_leave_days}
                                    onChange={handleChange}
                                    min="0"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="label">Casual Leave Days</label>
                                <input
                                    type="number"
                                    name="casual_leave_days"
                                    className="input input-bordered w-full"
                                    value={formData.casual_leave_days}
                                    onChange={handleChange}
                                    min="0"
                                    required
                                />
                            </div>

                            <div className="pt-4">
                                <button
                                    type="submit"
                                    className="btn btn-primary w-full"
                                    disabled={submitting}
                                >
                                    {submitting ? 'Saving...' : 'Save Policy Changes'}
                                </button>
                                <p className="text-xs text-gray-500 mt-2 text-center">
                                    Changes will take effect automatically on Jan 1, {currentYear + 1}
                                </p>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LeavePolicy;
