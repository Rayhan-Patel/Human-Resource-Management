import { useState, useEffect } from 'react';
import { leaveAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const LeaveApprovals = () => {
    const [loading, setLoading] = useState(true);
    const [leaves, setLeaves] = useState([]);
    const [filterStatus, setFilterStatus] = useState('PENDING');
    const [processingId, setProcessingId] = useState(null);

    useEffect(() => {
        loadLeaves();
    }, [filterStatus]);

    const loadLeaves = async () => {
        setLoading(true);
        try {
            const response = await leaveAPI.getAllRequests({ status: filterStatus || undefined });
            setLeaves(response.data?.results || response.data || []);
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (id) => {
        setProcessingId(id);
        try {
            await leaveAPI.approveRequest(id, {});
            toast.success('Leave approved');
            loadLeaves();
        } catch (e) {
            toast.error('Failed');
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (id) => {
        setProcessingId(id);
        try {
            await leaveAPI.rejectRequest(id, {});
            toast.success('Leave rejected');
            loadLeaves();
        } catch (e) {
            toast.error('Failed');
        } finally {
            setProcessingId(null);
        }
    };

    const getStatusBadge = (status) => {
        const map = {
            PENDING: 'badge-warning',
            APPROVED: 'badge-success',
            REJECTED: 'badge-error',
        };
        return <span className={`badge ${map[status] || 'badge-gray'}`}>{status}</span>;
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Leave Approvals</h1>
                <p className="page-subtitle">Review employee leave requests</p>
            </div>

            <div className="content-card">
                <div className="content-card-header">
                    <h4 className="content-card-title">Requests</h4>
                    <select className="form-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ width: 'auto' }}>
                        <option value="">All</option>
                        <option value="PENDING">Pending</option>
                        <option value="APPROVED">Approved</option>
                        <option value="REJECTED">Rejected</option>
                    </select>
                </div>
                <div className="content-card-body">
                    {loading ? (
                        <div className="flex items-center justify-center" style={{ padding: '2rem' }}><div className="spinner"></div></div>
                    ) : leaves.length === 0 ? (
                        <p className="text-center text-muted">No requests</p>
                    ) : (
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Employee</th>
                                        <th>Type</th>
                                        <th>From</th>
                                        <th>To</th>
                                        <th>Days</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {leaves.map((l) => (
                                        <tr key={l.id}>
                                            <td>{l.employee_name}</td>
                                            <td>{l.leave_type}</td>
                                            <td>{format(new Date(l.start_date), 'MMM dd')}</td>
                                            <td>{format(new Date(l.end_date), 'MMM dd')}</td>
                                            <td>{l.days_count}</td>
                                            <td>{getStatusBadge(l.status)}</td>
                                            <td>
                                                {l.status === 'PENDING' && (
                                                    <div className="flex gap-sm">
                                                        <button className="btn btn-sm btn-success" onClick={() => handleApprove(l.id)} disabled={processingId === l.id}>✓</button>
                                                        <button className="btn btn-sm btn-danger" onClick={() => handleReject(l.id)} disabled={processingId === l.id}>✕</button>
                                                    </div>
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
        </div>
    );
};

export default LeaveApprovals;
