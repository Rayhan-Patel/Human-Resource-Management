import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute, HRRoute, PublicRoute } from './components/ProtectedRoute';

// Layouts
import DashboardLayout from './components/Layout/DashboardLayout';

// Auth Pages
import Login from './pages/Auth/Login';
import Signup from './pages/Auth/Signup';
import ChangePassword from './pages/Auth/ChangePassword';

// Employee Pages
import EmployeeDashboard from './pages/Employee/Dashboard';
import MyProfile from './pages/Employee/MyProfile';
import MyAttendance from './pages/Employee/MyAttendance';
import MyLeave from './pages/Employee/MyLeave';
import MyPayroll from './pages/Employee/MyPayroll';
import Team from './pages/Employee/Team';

// Admin/HR Pages
import AdminDashboard from './pages/Admin/Dashboard';
import EmployeeDirectory from './pages/Admin/EmployeeDirectory';
import EmployeeDetail from './pages/Admin/EmployeeDetail';
import AttendanceOverview from './pages/Admin/AttendanceOverview';
import LeaveApprovals from './pages/Admin/LeaveApprovals';
import PayrollManagement from './pages/Admin/PayrollManagement';
import LeavePolicy from './pages/Admin/LeavePolicy';

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 4000,
                        style: {
                            background: '#1e293b',
                            color: '#fff',
                            borderRadius: '8px',
                        },
                    }}
                />

                <Routes>
                    {/* Public Routes */}
                    <Route path="/login" element={
                        <PublicRoute>
                            <Login />
                        </PublicRoute>
                    } />
                    <Route path="/signup" element={
                        <PublicRoute>
                            <Signup />
                        </PublicRoute>
                    } />

                    {/* Change Password Route - Must be authenticated but no DashboardLayout */}
                    <Route path="/change-password" element={
                        <ProtectedRoute>
                            <ChangePassword />
                        </ProtectedRoute>
                    } />

                    {/* Employee Routes */}
                    <Route path="/dashboard" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <EmployeeDashboard />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="/profile" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <MyProfile />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="/attendance" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <MyAttendance />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="/leave" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <MyLeave />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="/payroll" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <MyPayroll />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="/team" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <Team />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />

                    {/* Admin/HR Routes */}
                    <Route path="/admin" element={
                        <HRRoute>
                            <DashboardLayout>
                                <AdminDashboard />
                            </DashboardLayout>
                        </HRRoute>
                    } />
                    <Route path="/admin/employees" element={
                        <HRRoute>
                            <DashboardLayout>
                                <EmployeeDirectory />
                            </DashboardLayout>
                        </HRRoute>
                    } />
                    <Route path="/admin/employees/:id" element={
                        <HRRoute>
                            <DashboardLayout>
                                <EmployeeDetail />
                            </DashboardLayout>
                        </HRRoute>
                    } />
                    <Route path="/admin/attendance" element={
                        <HRRoute>
                            <DashboardLayout>
                                <AttendanceOverview />
                            </DashboardLayout>
                        </HRRoute>
                    } />
                    <Route path="/admin/leave" element={
                        <HRRoute>
                            <DashboardLayout>
                                <LeaveApprovals />
                            </DashboardLayout>
                        </HRRoute>
                    } />
                    <Route path="/admin/payroll" element={
                        <HRRoute>
                            <DashboardLayout>
                                <PayrollManagement />
                            </DashboardLayout>
                        </HRRoute>
                    } />
                    <Route path="/admin/policy" element={
                        <HRRoute>
                            <DashboardLayout>
                                <LeavePolicy />
                            </DashboardLayout>
                        </HRRoute>
                    } />

                    {/* Default Redirect */}
                    <Route path="/" element={<Navigate to="/login" replace />} />
                    <Route path="*" element={<Navigate to="/login" replace />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
