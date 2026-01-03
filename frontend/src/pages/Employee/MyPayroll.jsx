import { useState, useEffect } from 'react';
import { payrollAPI } from '../../services/api';
import { format } from 'date-fns';
import { formatToIST } from '../../utils/dateUtils';

const MyPayroll = () => {
    const [loading, setLoading] = useState(true);
    const [payroll, setPayroll] = useState(null);
    const [history, setHistory] = useState([]);

    useEffect(() => {
        loadPayroll();
    }, []);

    const loadPayroll = async () => {
        try {
            const [payrollRes, historyRes] = await Promise.all([
                payrollAPI.getMyPayroll(),
                payrollAPI.getMyHistory(),
            ]);

            setPayroll(payrollRes.data);
            setHistory(historyRes.data?.results || historyRes.data || []);
        } catch (error) {
            console.error('Error loading payroll:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
        }).format(amount || 0);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center" style={{ minHeight: '400px' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="payroll-page">
            <div className="page-header">
                <h1 className="page-title">My Payroll</h1>
                <p className="page-subtitle">View your salary details and payment history</p>
            </div>

            {/* Salary Summary */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon primary">💰</div>
                    <div className="stat-content">
                        <div className="stat-label">Basic Salary</div>
                        <div className="stat-value">{formatCurrency(payroll?.basic_salary)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon success">➕</div>
                    <div className="stat-content">
                        <div className="stat-label">Total Allowances</div>
                        <div className="stat-value">{formatCurrency(payroll?.total_allowances)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon warning">➖</div>
                    <div className="stat-content">
                        <div className="stat-label">Total Deductions</div>
                        <div className="stat-value">{formatCurrency(payroll?.total_deductions)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon secondary">💵</div>
                    <div className="stat-content">
                        <div className="stat-label">Net Salary</div>
                        <div className="stat-value">{formatCurrency(payroll?.net_salary)}</div>
                    </div>
                </div>
            </div>

            <div className="payroll-grid">
                {/* Salary Breakdown */}
                <div className="content-card">
                    <div className="content-card-header">
                        <h4 className="content-card-title">Salary Breakdown</h4>
                    </div>
                    <div className="content-card-body">
                        <div className="salary-section">
                            <h5 className="section-title">Earnings</h5>
                            <div className="salary-items">
                                <div className="salary-item">
                                    <span>Basic Salary</span>
                                    <span className="text-success">{formatCurrency(payroll?.basic_salary)}</span>
                                </div>
                                <div className="salary-item">
                                    <span>HRA</span>
                                    <span className="text-success">{formatCurrency(payroll?.hra)}</span>
                                </div>
                                <div className="salary-item">
                                    <span>Transport Allowance</span>
                                    <span className="text-success">{formatCurrency(payroll?.transport_allowance)}</span>
                                </div>
                                <div className="salary-item">
                                    <span>Medical Allowance</span>
                                    <span className="text-success">{formatCurrency(payroll?.medical_allowance)}</span>
                                </div>
                                <div className="salary-item">
                                    <span>Other Allowances</span>
                                    <span className="text-success">{formatCurrency(payroll?.other_allowances)}</span>
                                </div>
                                <div className="salary-item total">
                                    <span>Gross Salary</span>
                                    <span>{formatCurrency(payroll?.gross_salary)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="salary-section">
                            <h5 className="section-title">Deductions</h5>
                            <div className="salary-items">
                                <div className="salary-item">
                                    <span>Tax Deduction</span>
                                    <span className="text-error">-{formatCurrency(payroll?.tax_deduction)}</span>
                                </div>
                                <div className="salary-item">
                                    <span>Provident Fund</span>
                                    <span className="text-error">-{formatCurrency(payroll?.provident_fund)}</span>
                                </div>
                                <div className="salary-item">
                                    <span>Other Deductions</span>
                                    <span className="text-error">-{formatCurrency(payroll?.other_deductions)}</span>
                                </div>
                                <div className="salary-item total">
                                    <span>Total Deductions</span>
                                    <span className="text-error">-{formatCurrency(payroll?.total_deductions)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="net-salary-box">
                            <span>Net Salary</span>
                            <span className="net-amount">{formatCurrency(payroll?.net_salary)}</span>
                        </div>
                    </div>
                </div>

                {/* Payment History */}
                <div className="content-card">
                    <div className="content-card-header">
                        <h4 className="content-card-title">Payment History</h4>
                    </div>
                    <div className="content-card-body">
                        {history.length === 0 ? (
                            <p className="text-center text-muted">No payment history available</p>
                        ) : (
                            <div className="payment-list">
                                {history.map((payment) => (
                                    <div key={payment.id} className="payment-item">
                                        <div>
                                            <div className="payment-period">
                                                {format(new Date(payment.year, payment.month - 1), 'MMMM yyyy')}
                                            </div>
                                            <div className="payment-date">
                                                {payment.paid_date
                                                    ? `Paid on ${format(new Date(payment.paid_date), 'MMM dd, yyyy')}`
                                                    : 'Payment pending'}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="payment-amount">{formatCurrency(payment.net_salary)}</div>
                                            <span className={`badge badge-${payment.status === 'PAID' ? 'success' : 'warning'}`}>
                                                {payment.status}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
        .payroll-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
          gap: var(--spacing-lg);
        }
        .salary-section {
          margin-bottom: var(--spacing-lg);
        }
        .section-title {
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--gray-500);
          text-transform: uppercase;
          margin-bottom: var(--spacing-md);
        }
        .salary-items {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .salary-item {
          display: flex;
          justify-content: space-between;
          padding: 0.5rem 0;
          border-bottom: 1px solid var(--gray-100);
        }
        .salary-item.total {
          font-weight: 600;
          border-bottom: 2px solid var(--gray-200);
          padding-top: 0.75rem;
        }
        .net-salary-box {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-lg);
          background: linear-gradient(135deg, var(--primary-500) 0%, var(--primary-600) 100%);
          border-radius: var(--radius-lg);
          color: white;
          margin-top: var(--spacing-lg);
        }
        .net-salary-box span:first-child {
          font-weight: 500;
        }
        .net-amount {
          font-size: 1.5rem;
          font-weight: 700;
        }
        .payment-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .payment-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-md);
          background: var(--gray-50);
          border-radius: var(--radius-md);
        }
        .payment-period {
          font-weight: 600;
          margin-bottom: 0.25rem;
        }
        .payment-date {
          font-size: 0.8rem;
          color: var(--gray-500);
        }
        .payment-amount {
          font-weight: 600;
          margin-bottom: 0.25rem;
        }
        .text-right { text-align: right; }
      `}</style>
        </div>
    );
};

export default MyPayroll;
