import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, companyAPI } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        const token = localStorage.getItem('access_token');
        if (token) {
            try {
                const response = await authAPI.getCurrentUser();
                setUser(response.data);
                setIsAuthenticated(true);
            } catch (error) {
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
                setUser(null);
                setIsAuthenticated(false);
            }
        }
        setLoading(false);
    };

    const login = async (email, password, employee_id) => {
        const loginData = {};
        if (employee_id) {
            loginData.employee_id = employee_id;
        } else if (email) {
            loginData.email = email;
        }
        loginData.password = password;

        const response = await authAPI.login(loginData);
        const { access, refresh, user: userData } = response.data;

        localStorage.setItem('access_token', access);
        localStorage.setItem('refresh_token', refresh);
        setUser(userData);
        setIsAuthenticated(true);

        return userData;
    };

    const registerCompany = async (companyData) => {
        const response = await companyAPI.register(companyData);
        const { tokens, user } = response.data;

        localStorage.setItem('access_token', tokens.access);
        localStorage.setItem('refresh_token', tokens.refresh);
        setUser(user);
        setIsAuthenticated(true);

        return user;
    };

    const logout = async () => {
        try {
            const refreshToken = localStorage.getItem('refresh_token');
            if (refreshToken) {
                await authAPI.logout(refreshToken);
            }
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            setUser(null);
            setIsAuthenticated(false);
        }
    };

    const isAdmin = () => {
        return user?.role === 'ADMIN';
    };

    const isHR = () => {
        return user?.role === 'HR';
    };

    const isAdminOrHR = () => {
        return user?.role === 'ADMIN' || user?.role === 'HR';
    };

    const isEmployee = () => {
        return user?.role === 'EMPLOYEE';
    };

    const value = {
        user,
        loading,
        isAuthenticated,
        login,
        registerCompany,
        logout,
        isAdmin,
        isHR,
        isAdminOrHR,
        isEmployee,
        checkAuth,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
