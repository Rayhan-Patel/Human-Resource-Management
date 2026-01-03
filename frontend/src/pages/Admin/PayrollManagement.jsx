import { useState, useEffect } from 'react';
import { payrollAPI } from '../../services/api';
import { format } from 'date-fns';

const PayrollManagement = () => {
    const [loading, setLoading] = useState(true);
    const [payrolls, setPayrolls] = useState([]);

    useEffect(() => {
        loadPayrolls();
    }, []);

    const loadPayrolls = async () => {
        try {
            const response = await payrollAPI.getAllPayrolls();
            setPayrolls(response.data?.results || response.data || []);
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency', currency: 'INR', minimumFractionDigits: 0
        }).format(amount || 0);
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Payroll Management</h1>
                <p className="page-subtitle">Manage employee salaries and payroll</p>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon primary">👥</div>
                    <div className="stat-content">
                        <div className="stat-label">Employees</div>
                        <div className="stat-value">{payrolls.length}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon success">💰</div>
                    <div className="stat-content">
                        <div className="stat-label">Total Payroll</div>
                        <div className="stat-value">{formatCurrency(payrolls.reduce((sum, p) => sum + parseFloat(p.net_salary || 0), 0))}</div>
                    </div>
                </div>
            </div>

            <div className="content-card">
                <div className="content-card-header">
                    <h4 className="content-card-title">Employee Salaries</h4>
                </div>
                <div className="content-card-body">
                    {loading ? (
                        <div className="flex items-center justify-center" style={{ padding: '2rem' }}><div className="spinner"></div></div>
                    ) : payrolls.length === 0 ? (
                        <p className="text-center text-muted">No payroll records</p>
                    ) : (
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Employee</th>
                                        <th>Basic</th>
                                        <th>Allowances</th>
                                        <th>Deductions</th>
                                        <th>Net Salary</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {payrolls.map((p) => (
                                        <tr key={p.id}>
                                            <td>
                                                <div>
                                                    <div style={{ fontWeight: 500 }}>{p.employee_name}</div>
                                                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>{p.employee_id}</div>
                                                </div>
                                            </td>
                                            <td>{formatCurrency(p.basic_salary)}</td>
                                            <td className="text-success">+{formatCurrency(p.total_allowances)}</td>
                                            <td className="text-error">-{formatCurrency(p.total_deductions)}</td>
                                            <td style={{ fontWeight: 600 }}>{formatCurrency(p.net_salary)}</td>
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

export default PayrollManagement;
