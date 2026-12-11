import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config/api.js';
const AuthContext = createContext({
    user: null,
    loading: true,
    login: () => { },
    logout: () => { },
});
export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        try {
            const token = localStorage.getItem('token');
            const cached = localStorage.getItem('skillpath_user');
            return token && cached ? JSON.parse(cached) : null;
        }
        catch {
            return null;
        }
    });
    const [loading, setLoading] = useState(() => {
        const token = localStorage.getItem('token');
        const cached = localStorage.getItem('skillpath_user');
        return Boolean(token && !cached);
    });
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            axios.get(`${API_URL}/auth/me`, {
                headers: { Authorization: `Bearer ${token}` }
            }).then((res) => {
                setUser(res.data.data);
                try {
                    localStorage.setItem('skillpath_user', JSON.stringify(res.data.data));
                }
                catch { /* ignore quota */ }
            }).catch((err) => {
                if (err.response?.status === 401 || !localStorage.getItem('skillpath_user')) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('skillpath_user');
                    setUser(null);
                }
            }).finally(() => {
                setLoading(false);
            });
        }
        else {
            localStorage.removeItem('skillpath_user');
            setLoading(false);
        }
    }, []);
    const login = (token, userData) => {
        localStorage.setItem('token', token);
        try {
            localStorage.setItem('skillpath_user', JSON.stringify(userData));
        }
        catch { /* ignore quota */ }
        setUser(userData);
    };
    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('skillpath_user');
        try {
            sessionStorage.clear();
        }
        catch { /* ignore */ }
        setUser(null);
    };
    return (<AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>);
};
export const useAuth = () => useContext(AuthContext);
