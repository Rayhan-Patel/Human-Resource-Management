import { useState, useEffect } from 'react';
import { leaveAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isSameDay } from 'date-fns';
import { formatToIST, isWeekend } from '../../utils/dateUtils';

const LeaveApprovals = () => {
    const [loading, setLoading] = useState(true);
    const [leaves, setLeaves] = useState([]);
    const [filterStatus, setFilterStatus] = useState('PENDING');
    const [processingId, setProcessingId] = useState(null);
    const [calendarData, setCalendarData] = useState(null);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(null);
    const [hoveredDate, setHoveredDate] = useState(null);

    useEffect(() => {
        loadLeaves();
    }, [filterStatus]);

    useEffect(() => {
        loadCalendar();
    }, [currentMonth]);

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

    const loadCalendar = async () => {
        try {
            const response = await leaveAPI.getCalendar({
                year: currentMonth.getFullYear(),
                month: currentMonth.getMonth() + 1,
            });
            setCalendarData(response.data);
        } catch (error) {
            console.error('Error loading calendar:', error);
        }
    };

    const handleApprove = async (id) => {
        setProcessingId(id);
        try {
            await leaveAPI.approveRequest(id, {});
            toast.success('Leave approved');
            loadLeaves();
            loadCalendar();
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

    const getLeaveTypeBadge = (type) => {
        const map = {
            PAID: { class: 'badge-success', label: '🏖️ Paid' },
            SICK: { class: 'badge-warning', label: '🏥 Sick' },
            UNPAID: { class: 'badge-gray', label: '📋 Unpaid' },
        };
        const config = map[type] || { class: 'badge-gray', label: type };
        return <span className={`badge ${config.class}`}>{config.label}</span>;
    };

    // Calendar rendering
    const renderCalendar = () => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(currentMonth);
        const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
        const startDay = monthStart.getDay();

        const prevMonth = () => {
            setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
        };

        const nextMonth = () => {
            setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
        };

        const getEmployeesOnLeave = (date) => {
            if (!calendarData?.calendar) return [];
            const dateStr = format(date, 'yyyy-MM-dd');
            return calendarData.calendar[dateStr] || [];
        };

        return (
            <div className="leave-calendar">
                <div className="calendar-header">
                    <button className="btn btn-sm btn-secondary" onClick={prevMonth}>←</button>
                    <h4>{format(currentMonth, 'MMMM yyyy')}</h4>
                    <button className="btn btn-sm btn-secondary" onClick={nextMonth}>→</button>
                </div>
                <div className="calendar-grid">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                        <div key={day} className={`calendar-day-header ${index === 0 || index === 6 ? 'weekend-header' : ''}`}>{day}</div>
                    ))}
                    {Array(startDay).fill(null).map((_, i) => (
                        <div key={`empty-${i}`} className="calendar-day empty"></div>
                    ))}
                    {days.map(day => {
                        const employeesOnLeave = getEmployeesOnLeave(day);
                        const hasLeaves = employeesOnLeave.length > 0;
                        const dateStr = format(day, 'yyyy-MM-dd');
                        const isHovered = hoveredDate === dateStr;
                        const isSelected = selectedDate === dateStr;
                        const isWeekendDay = isWeekend(day);

                        return (
                            <div
                                key={day.toISOString()}
                                className={`calendar-day ${isToday(day) ? 'today' : ''} ${hasLeaves ? 'has-leaves' : ''} ${isSelected ? 'selected' : ''} ${isWeekendDay ? 'weekend' : ''}`}
                                onMouseEnter={() => setHoveredDate(dateStr)}
                                onMouseLeave={() => setHoveredDate(null)}
                                onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                            >
                                <span className="day-number">{format(day, 'd')}</span>
                                {hasLeaves && (
                                    <span className="leave-count">{employeesOnLeave.length}</span>
                                )}
                                {(isHovered || isSelected) && hasLeaves && (
                                    <div className="leave-tooltip">
                                        <div className="tooltip-header">{format(day, 'MMM dd, yyyy')}</div>
                                        {employeesOnLeave.map((emp, i) => (
                                            <div key={i} className="tooltip-item">
                                                <span>{emp.employee_name}</span>
                                                <span className="leave-type-small">{emp.leave_type}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Leave Approvals</h1>
                <p className="page-subtitle">Review employee leave requests</p>
            </div>

            {/* Leave Summary Cards */}
            {calendarData && (
                <div className="stats-grid mb-lg">
                    <div className="stat-card">
                        <div className="stat-icon warning">📅</div>
                        <div className="stat-content">
                            <div className="stat-label">On Leave Today</div>
                            <div className="stat-value">{calendarData.on_leave_today?.length || 0}</div>
                            <div className="stat-change">
                                {calendarData.on_leave_today?.map(e => e.employee_name).join(', ') || 'No one on leave'}
                            </div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon primary">📆</div>
                        <div className="stat-content">
                            <div className="stat-label">Upcoming Leaves</div>
                            <div className="stat-value">{calendarData.upcoming?.length || 0}</div>
                            <div className="stat-change">days with leaves in next 7 days</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon success">✅</div>
                        <div className="stat-content">
                            <div className="stat-label">Pending Requests</div>
                            <div className="stat-value">{leaves.filter(l => l.status === 'PENDING').length}</div>
                            <div className="stat-change">awaiting approval</div>
                        </div>
                    </div>
                </div>
            )}

            {/* Leave Calendar */}
            <div className="content-card mb-lg">
                <div className="content-card-header">
                    <h4 className="content-card-title">Leave Calendar</h4>
                </div>
                <div className="content-card-body">
                    {renderCalendar()}
                </div>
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
                                        <th>Certificate</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {leaves.map((l) => (
                                        <tr key={l.id}>
                                            <td>{l.employee_name}</td>
                                            <td>{l.leave_type}</td>
                                            <td>{formatToIST(l.start_date, 'MMM dd')}</td>
                                            <td>{formatToIST(l.end_date, 'MMM dd')}</td>
                                            <td>{l.days_count}</td>
                                            <td>
                                                {l.certificate_url ? (
                                                    <a
                                                        href={l.certificate_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-primary"
                                                        style={{ textDecoration: 'underline' }}
                                                    >
                                                        View Certificate
                                                    </a>
                                                ) : (
                                                    l.leave_type === 'SICK' ? 'No certificate' : '-'
                                                )}
                                            </td>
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

            <style>{`
                .mb-lg { margin-bottom: 1.5rem; }
                .leave-calendar { padding: 1rem; }
                .calendar-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 1rem;
                }
                .calendar-header h4 {
                    margin: 0;
                    font-weight: 600;
                }
                .calendar-grid {
                    display: grid;
                    grid-template-columns: repeat(7, 1fr);
                    gap: 4px;
                    position: relative;
                }
                .calendar-day-header {
                    text-align: center;
                    font-weight: 600;
                    padding: 0.5rem;
                    font-size: 0.75rem;
                    color: var(--text-secondary);
                    z-index: 1;
                }
                .calendar-day-header.weekend-header {
                    color: var(--error-600);
                    background: var(--error-50);
                    border-radius: 4px;
                }
                .calendar-day {
                    position: relative;
                    min-height: 60px;
                    padding: 0.5rem;
                    border: 1px solid var(--border-color);
                    border-radius: 4px;
                    cursor: pointer;
                    transition: all 0.2s;
                    background: var(--bg-primary);
                    z-index: 1;
                }
                .calendar-day:hover {
                    border-color: var(--primary-500);
                    background: var(--bg-secondary);
                    transform: translateY(-1px);
                    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                    z-index: 1001;
                }
                .calendar-day.empty {
                    background: transparent;
                    border: none;
                    cursor: default;
                }
                .calendar-day.empty:hover {
                    transform: none;
                    box-shadow: none;
                }
                .calendar-day.weekend {
                    background: var(--gray-50);
                    border-color: var(--gray-200);
                }
                .calendar-day.weekend .day-number {
                    color: var(--error-600);
                }
                .calendar-day.weekend:hover {
                    background: var(--gray-100);
                    border-color: var(--gray-300);
                }
                .calendar-day.today {
                    border-color: var(--primary-500);
                    background: var(--primary-50);
                    box-shadow: 0 0 0 2px var(--primary-100);
                }
                .calendar-day.today .day-number {
                    background: var(--primary-600);
                    color: white;
                    border-radius: 50%;
                    width: 24px;
                    height: 24px;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 600;
                }
                .calendar-day.has-leaves {
                    background: var(--warning-50);
                    border-color: var(--warning-300);
                }
                .calendar-day.has-leaves:hover {
                    background: var(--warning-100);
                    border-color: var(--warning-400);
                }
                .calendar-day.selected {
                    border-color: var(--primary-500);
                    box-shadow: 0 0 0 3px var(--primary-100);
                }
                .day-number {
                    font-weight: 500;
                    font-size: 0.875rem;
                    color: var(--text-primary);
                    position: relative;
                    z-index: 1;
                }
                .leave-count {
                    position: absolute;
                    top: 4px;
                    right: 4px;
                    background: var(--warning-600);
                    color: white;
                    font-size: 0.65rem;
                    font-weight: 600;
                    padding: 2px 6px;
                    border-radius: 10px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.2);
                    z-index: 2;
                }
                .leave-tooltip {
                    position: absolute;
                    top: 100%;
                    left: 50%;
                    transform: translateX(-50%);
                    z-index: 2000;
                    background: white;
                    border: 2px solid var(--primary-500);
                    border-radius: 8px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.3);
                    min-width: 200px;
                    max-width: 280px;
                    padding: 0.75rem;
                    margin-top: 8px;
                    pointer-events: none;
                }
                .leave-tooltip::before {
                    content: '';
                    position: absolute;
                    top: -8px;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 0;
                    height: 0;
                    border-left: 8px solid transparent;
                    border-right: 8px solid transparent;
                    border-bottom: 8px solid var(--primary-500);
                    z-index: 2001;
                }
                .tooltip-header {
                    font-weight: 600;
                    font-size: 0.8rem;
                    color: var(--text-primary);
                    border-bottom: 1px solid var(--border-color);
                    padding-bottom: 0.5rem;
                    margin-bottom: 0.5rem;
                }
                .tooltip-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 0.75rem;
                    padding: 0.25rem 0;
                    color: var(--text-secondary);
                    gap: 0.5rem;
                }
                .tooltip-item span:first-child {
                    font-weight: 500;
                    color: var(--text-primary);
                    flex: 1;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .leave-type-small {
                    font-size: 0.65rem;
                    padding: 2px 6px;
                    background: var(--primary-100);
                    color: var(--primary-700);
                    border-radius: 4px;
                    font-weight: 600;
                    flex-shrink: 0;
                }
                .stats-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                    gap: 1rem;
                }
            `}</style>
        </div>
    );
};

export default LeaveApprovals;
