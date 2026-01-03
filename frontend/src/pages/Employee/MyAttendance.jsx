import { useState, useEffect } from 'react';
import { attendanceAPI } from '../../services/api';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { formatToIST, formatTimeToIST } from '../../utils/dateUtils';

const MyAttendance = () => {
    const [loading, setLoading] = useState(true);
    const [attendance, setAttendance] = useState([]);
    const [summary, setSummary] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    useEffect(() => {
        loadAttendance();
    }, [selectedMonth, selectedYear]);

    const loadAttendance = async () => {
        setLoading(true);
        try {
            const [attendanceRes, summaryRes] = await Promise.all([
                attendanceAPI.getMyAttendance({ month: selectedMonth, year: selectedYear }),
                attendanceAPI.getSummary({ month: selectedMonth, year: selectedYear }),
            ]);

            setAttendance(attendanceRes.data?.results || attendanceRes.data || []);
            setSummary(summaryRes.data);
        } catch (error) {
            console.error('Error loading attendance:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            PRESENT: { class: 'badge-success', label: 'Present' },
            ABSENT: { class: 'badge-error', label: 'Absent' },
            HALF_DAY: { class: 'badge-warning', label: 'Half Day' },
            LEAVE: { class: 'badge-primary', label: 'On Leave' },
            HOLIDAY: { class: 'badge-gray', label: 'Holiday' },
        };
        const config = statusMap[status] || { class: 'badge-gray', label: status };
        return <span className={`badge ${config.class}`}>{config.label}</span>;
    };

    const months = [
        { value: 1, label: 'January' }, { value: 2, label: 'February' },
        { value: 3, label: 'March' }, { value: 4, label: 'April' },
        { value: 5, label: 'May' }, { value: 6, label: 'June' },
        { value: 7, label: 'July' }, { value: 8, label: 'August' },
        { value: 9, label: 'September' }, { value: 10, label: 'October' },
        { value: 11, label: 'November' }, { value: 12, label: 'December' },
    ];

    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

    return (
        <div className="attendance-page">
            <div className="page-header">
                <h1 className="page-title">My Attendance</h1>
                <p className="page-subtitle">Track your daily attendance records</p>
            </div>

            {/* Summary Cards */}
            {summary && (
                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-icon success">✅</div>
                        <div className="stat-content">
                            <div className="stat-label">Present Days</div>
                            <div className="stat-value">{summary.present_days}</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon warning">⏱️</div>
                        <div className="stat-content">
                            <div className="stat-label">Half Days</div>
                            <div className="stat-value">{summary.half_days}</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon primary">🏖️</div>
                        <div className="stat-content">
                            <div className="stat-label">Leave Days</div>
                            <div className="stat-value">{summary.leave_days}</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon secondary">⏰</div>
                        <div className="stat-content">
                            <div className="stat-label">Total Hours</div>
                            <div className="stat-value">{summary.total_hours}h</div>
                        </div>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="content-card">
                <div className="content-card-header">
                    <h4 className="content-card-title">Attendance Records</h4>
                    <div className="flex gap-md">
                        <select
                            className="form-select"
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                            style={{ width: 'auto' }}
                        >
                            {months.map(m => (
                                <option key={m.value} value={m.value}>{m.label}</option>
                            ))}
                        </select>
                        <select
                            className="form-select"
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                            style={{ width: 'auto' }}
                        >
                            {years.map(y => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                    </div>
                </div>
                <div className="content-card-body">
                    {loading ? (
                        <div className="flex items-center justify-center" style={{ padding: '2rem' }}>
                            <div className="spinner"></div>
                        </div>
                    ) : attendance.length === 0 ? (
                        <p className="text-center text-muted">No attendance records found for this period</p>
                    ) : (
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Day</th>
                                        <th>Check In</th>
                                        <th>Check Out</th>
                                        <th>Hours</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {attendance.map((record) => (
                                        <tr key={record.id}>
                                            <td>{formatToIST(record.date, 'MMM dd, yyyy')}</td>
                                            <td>{formatToIST(record.date, 'EEEE')}</td>
                                            <td>{formatTimeToIST(record.check_in)}</td>
                                            <td>{formatTimeToIST(record.check_out)}</td>
                                            <td>{record.hours_worked}h</td>
                                            <td>{getStatusBadge(record.status)}</td>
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

export default MyAttendance;
