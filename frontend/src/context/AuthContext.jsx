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
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            axios.get(`${API_URL}/auth/me`, {
                headers: { Authorization: `Bearer ${token}` }
            }).then((res) => {
                setUser(res.data.data);
            }).catch(() => {
                localStorage.removeItem('token');
                setUser(null);
            }).finally(() => {
                setLoading(false);
            });
        }
        else {
            setLoading(false);
        }
    }, []);
    const login = (token, userData) => {
        localStorage.setItem('token', token);
        setUser(userData);
    };
    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
    };
    return (<AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>);
};
export const useAuth = () => useContext(AuthContext);
