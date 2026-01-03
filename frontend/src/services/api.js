import axios from 'axios';

const API_URL = '/api';

// Create axios instance
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add auth token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        // If sending FormData, delete Content-Type so browser sets correct multipart boundary
        if (config.data instanceof FormData) {
            delete config.headers['Content-Type'];
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            try {
                const refreshToken = localStorage.getItem('refresh_token');
                if (refreshToken) {
                    const response = await axios.post(`${API_URL}/auth/refresh/`, {
                        refresh: refreshToken,
                    });

                    const { access } = response.data;
                    localStorage.setItem('access_token', access);

                    originalRequest.headers.Authorization = `Bearer ${access}`;
                    return api(originalRequest);
                }
            } catch (refreshError) {
                // Refresh failed, clear tokens and redirect to login
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
                window.location.href = '/login';
            }
        }

        return Promise.reject(error);
    }
);

// Auth API
export const authAPI = {
    login: (data) => api.post('/auth/login/', data),
    logout: (refresh) => api.post('/auth/logout/', { refresh }),
    getCurrentUser: () => api.get('/auth/me/'),
    changePassword: (data) => api.put('/auth/change-password/', data),
    getUsers: () => api.get('/auth/users/'),
    createEmployee: (data) => api.post('/auth/create-employee/', data),
};

// Company API
export const companyAPI = {
    register: (data) => api.post('/companies/register/', data),
    getMyCompany: () => api.get('/companies/my/'),
    updateMyCompany: (data) => api.patch('/companies/my/', data),
};

// Employee API
export const employeeAPI = {
    getMyProfile: () => api.get('/employees/profile/'),
    updateMyProfile: (data) => api.patch('/employees/profile/', data),
    getProfile: (id) => api.get(`/employees/profile/${id}/`),
    updateProfile: (id, data) => api.patch(`/employees/profile/${id}/`, data),
    getDirectory: (params) => api.get('/employees/directory/', { params }),
    getDepartments: () => api.get('/employees/departments/'),
};

// Attendance API
export const attendanceAPI = {
    checkIn: (data) => api.post('/attendance/check-in/', data),
    checkOut: (data) => api.post('/attendance/check-out/', data),
    getToday: () => api.get('/attendance/today/'),
    getMyAttendance: (params) => api.get('/attendance/my/', { params }),
    getSummary: (params) => api.get('/attendance/summary/', { params }),
    getOverview: (params) => api.get('/attendance/overview/', { params }),
    getTeamAttendance: () => api.get('/attendance/team/'),
    updateAttendance: (id, data) => api.patch(`/attendance/${id}/`, data),
};

// Leave API
export const leaveAPI = {
    createRequest: (data) => {
        const isFormData = data instanceof FormData;
        return api.post('/leave/request/', data, {
            headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined
        });
    },
    getMyRequests: (params) => api.get('/leave/my/', { params }),
    getMyBalance: () => api.get('/leave/balance/'),
    getLeaveTypes: () => api.get('/leave/types/'),
    getPolicy: () => api.get('/leave/policy/'),
    updatePolicy: (data) => api.post('/leave/policy/', data),
    getAllRequests: (params) => api.get('/leave/all/', { params }),
    getRequest: (id) => api.get(`/leave/${id}/`),
    cancelRequest: (id) => api.post(`/leave/${id}/cancel/`),
    approveRequest: (id, data) => api.post(`/leave/${id}/approve/`, data),
    rejectRequest: (id, data) => api.post(`/leave/${id}/reject/`, data),
    getCalendar: (params) => api.get('/leave/calendar/', { params }),
};

// Payroll API
export const payrollAPI = {
    getMyPayroll: () => api.get('/payroll/my/'),
    getMyHistory: () => api.get('/payroll/my/history/'),
    getAllPayrolls: (params) => api.get('/payroll/list/', { params }),
    getPayroll: (id) => api.get(`/payroll/${id}/`),
    updatePayroll: (id, data) => api.patch(`/payroll/${id}/`, data),
    getPayrollByUser: (userId) => api.get(`/payroll/user/${userId}/`),
    generatePayroll: (data) => api.post('/payroll/generate/', data),
    processPayment: (id) => api.post(`/payroll/${id}/process/`),
};

export default api;
